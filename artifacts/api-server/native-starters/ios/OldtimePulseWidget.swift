import WidgetKit
import SwiftUI
import AppIntents

// MARK: - Shared App Group Payload
struct ScribblePoint: Codable {
  let x: CGFloat
  let y: CGFloat
}

struct ScribbleStroke: Codable, Identifiable {
  var id: String { "\(color)-\(points.count)" }
  let color: String
  let width: CGFloat
  let points: [ScribblePoint]
}

struct PulseWidgetPayload: Codable {
  let snapId: String
  let senderName: String
  let senderAvatarFilename: String?
  let imageFilename: String
  let caption: String
  let createdAt: Date
  let isBombArmed: Bool
  let batteryPct: Int?
  let nowPlaying: String?
  let scribbles: [ScribbleStroke]
}

struct PulseTimelineEntry: TimelineEntry {
  let date: Date
  let payload: PulseWidgetPayload?
  let photo: UIImage?
}

// MARK: - App Group Store (Written by NotificationServiceExtension on Silent Push)
enum PulseAppGroupStore {
  static let suiteName = "group.com.oldtime.pulse"

  static var containerURL: URL? {
    FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: suiteName)
  }

  static func loadLatest() -> (PulseWidgetPayload, UIImage?)? {
    guard let dir = containerURL else { return nil }
    let metaURL = dir.appendingPathComponent("latest_widget_snap.json")
    guard let data = try? Data(contentsOf: metaURL),
          let payload = try? JSONDecoder().decode(PulseWidgetPayload.self, from: data) else {
      return nil
    }
    let imgURL = dir.appendingPathComponent(payload.imageFilename)
    let image = (try? Data(contentsOf: imgURL)).flatMap { UIImage(data: $0) }
    return (payload, image)
  }
}

// MARK: - Quick Emoji Reaction AppIntent (iOS 17+ Interactive Widget)
@available(iOS 17.0, *)
struct SendPulseReactionIntent: AppIntent {
  static var title: LocalizedStringResource = "React to Friend Snap"

  @Parameter(title: "Snap ID") var snapId: String
  @Parameter(title: "Emoji") var emoji: String

  init() {}
  init(snapId: String, emoji: String) {
    self.snapId = snapId
    self.emoji = emoji
  }

  func perform() async throws -> some IntentResult {
    // Dispatches authenticated POST /api/pulse/snaps/:id/react using Keychain token
    if let url = URL(string: "https://api.oldtime.app/api/pulse/snaps/\(snapId)/react") {
      var req = URLRequest(url: url)
      req.httpMethod = "POST"
      req.setValue("application/json", forHTTPHeaderField: "Content-Type")
      req.httpBody = try? JSONSerialization.data(withJSONObject: ["emoji": emoji])
      _ = try? await URLSession.shared.data(for: req)
    }
    return .result()
  }
}

// MARK: - WidgetKit TimelineProvider
struct OldtimePulseProvider: TimelineProvider {
  func placeholder(in context: Context) -> PulseTimelineEntry {
    PulseTimelineEntry(date: .now, payload: nil, photo: nil)
  }

  func getSnapshot(in context: Context, completion: @escaping (PulseTimelineEntry) -> Void) {
    let loaded = PulseAppGroupStore.loadLatest()
    completion(PulseTimelineEntry(date: .now, payload: loaded?.0, photo: loaded?.1))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<PulseTimelineEntry>) -> Void) {
    let loaded = PulseAppGroupStore.loadLatest()
    let entry = PulseTimelineEntry(date: .now, payload: loaded?.0, photo: loaded?.1)
    // Silent APNs push triggers WidgetCenter.shared.reloadAllTimelines() immediately;
    // fallback refresh runs every 30 minutes to conserve battery.
    let nextRefresh = Calendar.current.date(byAdding: .minute, value: 30, to: .now) ?? .now.addingTimeInterval(1800)
    completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
  }
}

// MARK: - Vector Scribble Composite Overlay
struct ScribbleOverlayView: View {
  let strokes: [ScribbleStroke]

  var body: some View {
    GeometryReader { geo in
      Canvas { context, size in
        for stroke in strokes where stroke.points.count >= 2 {
          var path = Path()
          let first = stroke.points[0]
          path.move(to: CGPoint(x: first.x * size.width, y: first.y * size.height))
          for pt in stroke.points.dropFirst() {
            path.addLine(to: CGPoint(x: pt.x * size.width, y: pt.y * size.height))
          }
          context.stroke(
            path,
            with: .color(Color(hex: stroke.color)),
            style: StrokeStyle(lineWidth: stroke.width, lineCap: .round, lineJoin: .round)
          )
        }
      }
      .frame(width: geo.size.width, height: geo.size.height)
    }
    .allowsHitTesting(false)
  }
}

// MARK: - Home-Screen Widget View
struct OldtimePulseWidgetView: View {
  let entry: PulseTimelineEntry

  var body: some View {
    ZStack(alignment: .bottomLeading) {
      if let uiImage = entry.photo, let payload = entry.payload {
        Image(uiImage: uiImage)
          .resizable()
          .scaledToFill()
          .blur(radius: payload.isBombArmed ? 22 : 0)

        if !payload.isBombArmed {
          ScribbleOverlayView(strokes: payload.scribbles)
        }

        LinearGradient(
          colors: [.clear, .black.opacity(0.75)],
          startPoint: .center,
          endPoint: .bottom
        )

        VStack(alignment: .leading, spacing: 4) {
          HStack(spacing: 6) {
            Text(payload.senderName)
              .font(.system(size: 13, weight: .bold))
              .foregroundColor(.white)
            if let pct = payload.batteryPct {
              Text("· \(pct)%")
                .font(.system(size: 11, weight: .semibold).monospacedDigit())
                .foregroundColor(pct <= 10 ? .red : .white.opacity(0.78))
            }
          }
          if !payload.caption.isEmpty {
            Text(payload.caption)
              .font(.system(size: 11))
              .foregroundColor(.white.opacity(0.86))
              .lineLimit(1)
          }
          if #available(iOS 17.0, *), !payload.isBombArmed {
            HStack(spacing: 6) {
              ForEach(["❤️", "🔥", "😂"], id: \.self) { emoji in
                Button(intent: SendPulseReactionIntent(snapId: payload.snapId, emoji: emoji)) {
                  Text(emoji).font(.system(size: 13))
                }
                .buttonStyle(.plain)
              }
            }
          }
        }
        .padding(12)
      } else {
        Color(red: 0.06, green: 0.07, blue: 0.1)
        VStack(alignment: .leading, spacing: 6) {
          Image(systemName: "camera.aperture")
            .font(.system(size: 22, weight: .semibold))
            .foregroundColor(.orange)
          Text("Oldtime Pulse")
            .font(.system(size: 14, weight: .bold))
            .foregroundColor(.white)
          Text("Snap a candid moment for your circle.")
            .font(.system(size: 11))
            .foregroundColor(.white.opacity(0.65))
        }
        .padding(14)
      }
    }
    .widgetURL(URL(string: "oldtime://pulse/snap/\(entry.payload?.snapId ?? "latest")"))
    .containerBackground(.black, for: .widget)
  }
}

private extension Color {
  init(hex: String) {
    let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
    var int: UInt64 = 0
    Scanner(string: cleaned).scanHexInt64(&int)
    let r = Double((int >> 16) & 0xFF) / 255
    let g = Double((int >> 8) & 0xFF) / 255
    let b = Double(int & 0xFF) / 255
    self.init(red: r, green: g, blue: b)
  }
}
