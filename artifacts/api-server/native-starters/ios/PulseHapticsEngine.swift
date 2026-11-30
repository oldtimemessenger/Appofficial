import Foundation
import CoreHaptics
import PushKit
import CallKit
import AVFoundation
import UIKit

/// Production CoreHaptics, Alternate App Icon, and PushKit/CallKit Walkie-Talkie engine for iOS.
final class PulseNativeEngine: NSObject, PKPushRegistryDelegate {
  static let shared = PulseNativeEngine()
  private var hapticEngine: CHHapticEngine?
  private let voipRegistry = PKPushRegistry(queue: .main)
  private let callProvider: CXProvider

  override init() {
    let config = CXProviderConfiguration()
    config.supportsVideo = false
    config.maximumCallsPerCallGroup = 1
    config.includesCallsInRecents = false
    self.callProvider = CXProvider(configuration: config)
    super.init()
    prepareHaptics()
    configurePushKit()
  }

  private func prepareHaptics() {
    guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
    hapticEngine = try? CHHapticEngine()
    try? hapticEngine?.start()
  }

  // MARK: - Tactile Haptic Strikes ("Slam", "Kiss", "Heart-Thump", "Ghost Co-Presence")
  func playStrike(_ type: String) {
    guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
    var events: [CHHapticEvent] = []

    switch type {
    case "slam":
      // Hammer Drop / Slam: Heavy rapid triple-thump impact
      let timings: [(TimeInterval, Float, Float)] = [
        (0.00, 1.0, 0.35),
        (0.11, 0.92, 0.25),
        (0.22, 1.0, 0.15),
      ]
      for (t, intensity, sharpness) in timings {
        events.append(CHHapticEvent(
          eventType: .hapticTransient,
          parameters: [
            CHHapticEventParameter(parameterID: .hapticIntensity, value: intensity),
            CHHapticEventParameter(parameterID: .hapticSharpness, value: sharpness),
          ],
          relativeTime: t
        ))
      }

    case "kiss":
      // Kiss: Soft rising flutter pattern
      events.append(CHHapticEvent(
        eventType: .hapticContinuous,
        parameters: [
          CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.45),
          CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.65),
        ],
        relativeTime: 0.0,
        duration: 0.22
      ))
      events.append(CHHapticEvent(
        eventType: .hapticTransient,
        parameters: [
          CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.8),
          CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.9),
        ],
        relativeTime: 0.24
      ))

    case "heart":
      // Heart-Thump: Realistic lub-dub double beat
      events.append(CHHapticEvent(
        eventType: .hapticTransient,
        parameters: [
          CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.85),
          CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.2),
        ],
        relativeTime: 0.0
      ))
      events.append(CHHapticEvent(
        eventType: .hapticTransient,
        parameters: [
          CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.65),
          CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.3),
        ],
        relativeTime: 0.16
      ))

    default:
      // Ghost Co-Presence magnetic snap
      events.append(CHHapticEvent(
        eventType: .hapticTransient,
        parameters: [
          CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.6),
          CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.75),
        ],
        relativeTime: 0.0
      ))
    }

    if let pattern = try? CHHapticPattern(events: events, parameters: []),
       let player = try? hapticEngine?.makePlayer(with: pattern) {
      try? hapticEngine?.start()
      try? player.start(atTime: 0)
    }
  }

  // MARK: - Streak-Unlocked Alternate App Icons
  func applyUnlockedAppIcon(named iconName: String?) {
    guard UIApplication.shared.supportsAlternateIcons else { return }
    let target = (iconName == "classic" || iconName?.isEmpty == true) ? nil : iconName
    UIApplication.shared.setAlternateIconName(target) { error in
      if let error = error {
        print("[Pulse] Alternate icon switch failed:", error.localizedDescription)
      }
    }
  }

  // MARK: - PushKit VoIP Wake (App Store Compliant — Must Report to CallKit Immediately)
  private func configurePushKit() {
    voipRegistry.delegate = self
    voipRegistry.desiredPushTypes = [.voIP]
  }

  func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) {
    let token = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
    // Sync token via PATCH /api/pulse/settings { voipPushToken: token }
    UserDefaults.standard.set(token, forKey: "pulse_voip_token")
  }

  func pushRegistry(
    _ registry: PKPushRegistry,
    didReceiveIncomingPushWith payload: PKPushPayload,
    for type: PKPushType,
    completion: @escaping () -> Void
  ) {
    // CRITICAL FOR APP STORE REVIEW: iOS 13+ strictly requires reporting every VoIP push to CallKit
    // (or using PTChannelManager PushToTalk framework on iOS 16+) synchronously or iOS terminates the app.
    let senderName = (payload.dictionaryPayload["senderName"] as? String) ?? "Close Friend"
    let update = CXCallUpdate()
    update.remoteHandle = CXHandle(type: .generic, value: senderName)
    update.localizedCallerName = "\(senderName) · Walkie"
    update.hasVideo = false

    let callUUID = UUID()
    callProvider.reportNewIncomingCall(with: callUUID, update: update) { _ in
      try? AVAudioSession.sharedInstance().setCategory(.playAndRecord, mode: .voiceChat, options: [.defaultToSpeaker, .allowBluetooth])
      try? AVAudioSession.sharedInstance().setActive(true)
      completion()
    }
  }
}
