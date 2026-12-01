import SwiftUI
import WidgetKit

@main
struct WorkMateApp: App {
    var body: some Scene { WindowGroup { GuideView() } }
}

/// 앱을 열면 보이는 안내 화면 (위젯 추가 방법)
struct GuideView: View {
    private let steps: [(String, String)] = [
        ("홈 화면 빈 곳을 길게 누르기", "아이콘이 흔들리면 왼쪽 위 '편집' → '위젯 추가'를 눌러요."),
        ("'업무메이트' 찾아서 추가", "작은 크기·중간 크기 중에 골라요. 잠금 화면에도 넣을 수 있어요."),
        ("위젯을 길게 눌러 '위젯 편집'", "월급, 출근·퇴근, 점심 시간, 월급날, 캐릭터를 넣어요."),
        ("끝!", "퇴근까지 남은 시간은 1초마다, 오늘 번 돈은 1분마다 바뀌어요."),
    ]
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("업무메이트").font(.system(size: 34, weight: .bold, design: .rounded))
                    Text("홈 화면에서 보는 퇴근 위젯").font(.system(size: 16, design: .rounded)).foregroundStyle(.secondary)
                }
                PreviewCard()
                ForEach(Array(steps.enumerated()), id: \.offset) { i, s in
                    HStack(alignment: .top, spacing: 14) {
                        Text("\(i + 1)").font(.system(size: 15, weight: .bold, design: .rounded))
                            .frame(width: 30, height: 30).background(Circle().fill(Color.primary)).foregroundStyle(Color(.systemBackground))
                        VStack(alignment: .leading, spacing: 4) {
                            Text(s.0).font(.system(size: 17, weight: .semibold, design: .rounded))
                            Text(s.1).font(.system(size: 14, design: .rounded)).foregroundStyle(.secondary)
                        }
                    }
                }
                Button("위젯 새로고침") { WidgetCenter.shared.reloadAllTimelines() }
                    .font(.system(size: 15, weight: .semibold, design: .rounded))
                    .padding(.vertical, 12).frame(maxWidth: .infinity)
                    .background(RoundedRectangle(cornerRadius: 14).stroke(Color.primary, lineWidth: 1.5))
                    .foregroundStyle(Color.primary)
            }
            .padding(24)
        }
    }
}

struct PreviewCard: View {
    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { ctx in
            let c = WorkConfig()
            let s = Wage.status(c, at: ctx.date)
            VStack(alignment: .leading, spacing: 8) {
                Text("예시 · 월급 300만 원, 9시~18시").font(.system(size: 12, design: .rounded)).foregroundStyle(.secondary)
                HStack(alignment: .firstTextBaseline) {
                    Text("오늘 번 돈").font(.system(size: 14, design: .rounded)).foregroundStyle(.secondary)
                    Spacer()
                    Text(Wage.won(s.earned)).font(.system(size: 24, weight: .semibold, design: .rounded)).monospacedDigit()
                }
                ProgressView(value: s.progress).tint(.primary)
                HStack {
                    Text("시급 " + Wage.won(s.hourly)); Spacer(); Text("월급날 D-\(s.paydayIn)")
                }.font(.system(size: 12, design: .rounded)).foregroundStyle(.secondary)
            }
            .padding(18)
            .background(RoundedRectangle(cornerRadius: 20).fill(Color(.secondarySystemBackground)))
        }
    }
}
