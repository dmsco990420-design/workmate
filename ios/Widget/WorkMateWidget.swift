import WidgetKit
import SwiftUI
import AppIntents

// MARK: - 위젯 편집 화면 (위젯 길게 눌러 '위젯 편집')

enum CharacterOption: String, AppEnum {
    case ganadi, gonyani, none
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "캐릭터"
    static var caseDisplayRepresentations: [CharacterOption: DisplayRepresentation] = [
        .ganadi: "가나디", .gonyani: "고냐니", .none: "없음",
    ]
    var imageName: String? {
        switch self { case .ganadi: return "ganadi"; case .gonyani: return "gonyani"; case .none: return nil }
    }
}

struct WorkMateIntent: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "업무메이트 설정"
    static var description = IntentDescription("월급과 출퇴근 시간을 넣으면 퇴근까지 남은 시간과 오늘 번 돈을 보여줘요.")

    @Parameter(title: "월급 (원)", default: 3_000_000) var salary: Int
    @Parameter(title: "출근 (예: 09:00)", default: "09:00") var start: String
    @Parameter(title: "퇴근 (예: 18:00)", default: "18:00") var end: String
    @Parameter(title: "점심 시작", default: "12:00") var lunchStart: String
    @Parameter(title: "점심 끝", default: "13:00") var lunchEnd: String
    @Parameter(title: "월급날 (일)", default: 25) var payday: Int
    @Parameter(title: "토요일도 근무", default: false) var saturday: Bool
    @Parameter(title: "캐릭터", default: .ganadi) var character: CharacterOption
    @Parameter(title: "갖고 싶은 것 (선택)", default: "") var goalName: String
    @Parameter(title: "그 가격 (원)", default: 0) var goalPrice: Int

    var config: WorkConfig {
        WorkConfig(salary: salary, start: start, end: end, lunchStart: lunchStart, lunchEnd: lunchEnd,
                   payday: payday, saturday: saturday, goalName: goalName, goalPrice: goalPrice)
    }
}

// MARK: - 타임라인

struct Entry: TimelineEntry {
    let date: Date
    let config: WorkConfig
    let status: WorkStatus
    let character: CharacterOption
}

struct Provider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entry {
        let c = WorkConfig(); return Entry(date: .now, config: c, status: Wage.status(c, at: .now), character: .ganadi)
    }
    func snapshot(for intent: WorkMateIntent, in context: Context) async -> Entry {
        let c = intent.config; return Entry(date: .now, config: c, status: Wage.status(c, at: .now), character: intent.character)
    }
    func timeline(for intent: WorkMateIntent, in context: Context) async -> Timeline<Entry> {
        // 1분마다 오늘 번 돈 갱신 (남은 시간은 화면에서 실시간으로 줄어듦)
        let c = intent.config
        let now = Date()
        let base = Calendar.current.date(bySetting: .second, value: 0, of: now) ?? now
        let entries = (0..<90).map { i -> Entry in
            let d = i == 0 ? now : base.addingTimeInterval(Double(i) * 60)
            return Entry(date: d, config: c, status: Wage.status(c, at: d), character: intent.character)
        }
        return Timeline(entries: entries, policy: .atEnd)
    }
}

// MARK: - 화면

private let ink = Color(red: 0.11, green: 0.11, blue: 0.11)
private let sub = Color(red: 0.53, green: 0.52, blue: 0.50)
private let cardBG = Color(red: 0.95, green: 0.95, blue: 0.94)

struct PhaseLabel: View {
    let s: WorkStatus
    var body: some View {
        switch s.phase {
        case .work, .lunch: Text("퇴근까지").font(.system(size: 12, weight: .medium, design: .rounded)).foregroundStyle(sub)
        case .before: Text("출근까지").font(.system(size: 12, weight: .medium, design: .rounded)).foregroundStyle(sub)
        case .done: Text("오늘도 수고했어요").font(.system(size: 12, weight: .medium, design: .rounded)).foregroundStyle(sub)
        case .off: Text("오늘은 쉬는 날").font(.system(size: 12, weight: .medium, design: .rounded)).foregroundStyle(sub)
        }
    }
}

struct BigTime: View {
    let s: WorkStatus
    var size: CGFloat = 30
    var body: some View {
        Group {
            switch s.phase {
            case .work, .lunch: Text(s.endDate, style: .timer)
            case .before: Text(s.startDate, style: .timer)
            case .done: Text("퇴근!")
            case .off: Text("휴무")
            }
        }
        .font(.system(size: size, weight: .semibold, design: .rounded))
        .monospacedDigit()
        .foregroundStyle(ink)
        .minimumScaleFactor(0.6)
        .lineLimit(1)
    }
}

struct Track: View {
    let s: WorkStatus
    let character: CharacterOption
    var body: some View {
        GeometryReader { g in
            let w = g.size.width
            let p = s.phase == .before || s.phase == .off ? 0 : s.progress
            ZStack(alignment: .bottomLeading) {
                Capsule().fill(Color.black.opacity(0.10)).frame(height: 4)
                Capsule().fill(ink).frame(width: max(4, w * p), height: 4)
                if let name = character.imageName {
                    Image(name).resizable().scaledToFit().frame(height: 34)
                        .offset(x: min(max(0, w * p - 17), w - 34), y: -4)
                } else {
                    Circle().fill(ink).frame(width: 10, height: 10).offset(x: min(max(0, w * p - 5), w - 10), y: 3)
                }
            }
            .frame(maxHeight: .infinity, alignment: .bottom)
        }
    }
}

struct SmallView: View {
    let e: Entry
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            PhaseLabel(s: e.status)
            BigTime(s: e.status, size: 28)
            Track(s: e.status, character: e.character).frame(height: 40)
            Text("오늘 " + Wage.won(e.status.earned))
                .font(.system(size: 13, weight: .semibold, design: .rounded)).foregroundStyle(ink)
                .minimumScaleFactor(0.7).lineLimit(1)
        }
    }
}

struct MediumView: View {
    let e: Entry
    var body: some View {
        HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 4) {
                PhaseLabel(s: e.status)
                BigTime(s: e.status, size: 34)
                Spacer(minLength: 0)
                Text("오늘 번 돈").font(.system(size: 11, design: .rounded)).foregroundStyle(sub)
                Text(Wage.won(e.status.earned))
                    .font(.system(size: 20, weight: .semibold, design: .rounded)).foregroundStyle(ink)
                    .minimumScaleFactor(0.7).lineLimit(1)
            }
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text("시급 " + Wage.won(e.status.hourly))
                    Spacer()
                    Text("월급날 D-\(e.status.paydayIn)")
                }
                .font(.system(size: 11, design: .rounded)).foregroundStyle(sub)
                if !e.config.goalName.isEmpty, let d = e.status.goalDays {
                    Text("\(e.config.goalName)까지 \(d)일")
                        .font(.system(size: 11, weight: .medium, design: .rounded)).foregroundStyle(ink).lineLimit(1)
                }
                Track(s: e.status, character: e.character)
                HStack {
                    Text("출근 " + e.config.start); Spacer(); Text(e.config.end + " 퇴근")
                }
                .font(.system(size: 10, design: .rounded)).foregroundStyle(sub)
            }
        }
    }
}

struct LockRectView: View {
    let e: Entry
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 4) {
                PhaseLabel(s: e.status)
                BigTime(s: e.status, size: 15)
            }
            ProgressView(value: e.status.progress).tint(.primary)
            Text("오늘 " + Wage.won(e.status.earned)).font(.system(size: 12, weight: .semibold, design: .rounded))
        }
    }
}

struct LockCircleView: View {
    let e: Entry
    var body: some View {
        Gauge(value: e.status.progress) {
            Text("퇴근")
        } currentValueLabel: {
            Text("\(Int(e.status.progress * 100))%").font(.system(size: 12, weight: .semibold, design: .rounded))
        }
        .gaugeStyle(.accessoryCircularCapacity)
    }
}

struct WorkMateWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View {
        switch family {
        case .systemMedium: MediumView(e: entry).containerBackground(cardBG, for: .widget)
        case .accessoryRectangular: LockRectView(e: entry).containerBackground(.clear, for: .widget)
        case .accessoryCircular: LockCircleView(e: entry).containerBackground(.clear, for: .widget)
        default: SmallView(e: entry).containerBackground(cardBG, for: .widget)
        }
    }
}

struct WorkMateWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "WorkMateWidget", intent: WorkMateIntent.self, provider: Provider()) { entry in
            WorkMateWidgetView(entry: entry)
        }
        .configurationDisplayName("업무메이트")
        .description("퇴근까지 남은 시간과 오늘 번 돈")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular])
    }
}

@main
struct WorkMateBundle: WidgetBundle {
    var body: some Widget { WorkMateWidget() }
}
