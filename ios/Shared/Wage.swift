import Foundation

/// 근무 설정 (위젯 편집 화면에서 받은 값)
struct WorkConfig {
    var salary: Int = 3_000_000
    var start = "09:00"
    var end = "18:00"
    var lunchStart = "12:00"
    var lunchEnd = "13:00"
    var payday = 25
    var saturday = false            // 토요일도 근무
    var goalName = ""
    var goalPrice = 0

    /// 근무 요일 (Calendar 기준 1=일 … 7=토)
    var workdays: Set<Int> { saturday ? [2, 3, 4, 5, 6, 7] : [2, 3, 4, 5, 6] }
}

enum Phase { case off, before, work, lunch, done }

struct WorkStatus {
    let phase: Phase
    let hourly: Double
    let earned: Double
    let endDate: Date        // 오늘 퇴근 시각
    let startDate: Date      // 오늘 출근 시각
    let progress: Double     // 0~1 (출근→퇴근)
    let paydayIn: Int
    let goalDays: Int?       // 목표 금액까지 남은 근무일
}

enum Wage {
    static func minutes(_ hhmm: String) -> Int {
        let p = hhmm.split(separator: ":").map { Int($0.trimmingCharacters(in: .whitespaces)) ?? 0 }
        let h = p.first ?? 0, m = p.count > 1 ? p[1] : 0
        return max(0, min(24 * 60, h * 60 + m))
    }

    static func overlap(_ a1: Double, _ a2: Double, _ b1: Double, _ b2: Double) -> Double {
        max(0, min(a2, b2) - max(a1, b1))
    }

    static var cal: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = .current; return c }

    /// 그 달의 근무일 수
    static func monthWorkdays(_ date: Date, _ c: WorkConfig) -> Int {
        guard let range = cal.range(of: .day, in: .month, for: date),
              let first = cal.date(from: cal.dateComponents([.year, .month], from: date)) else { return 0 }
        return range.reduce(0) { n, d in
            let day = cal.date(byAdding: .day, value: d - 1, to: first)!
            return n + (c.workdays.contains(cal.component(.weekday, from: day)) ? 1 : 0)
        }
    }

    /// 하루 실근무 분 (점심 제외)
    static func dailyMinutes(_ c: WorkConfig) -> Double {
        let s = Double(minutes(c.start)), e = Double(minutes(c.end))
        return max(0, e - s - overlap(s, e, Double(minutes(c.lunchStart)), Double(minutes(c.lunchEnd))))
    }

    /// 시급 = 월급 ÷ (이번 달 근무일 × 하루 근무시간)
    static func hourly(_ c: WorkConfig, _ now: Date) -> Double {
        let hours = Double(monthWorkdays(now, c)) * dailyMinutes(c) / 60
        return hours > 0 ? Double(c.salary) / hours : 0
    }

    static func daysToPayday(_ payday: Int, _ now: Date) -> Int {
        let today = cal.startOfDay(for: now)
        func target(_ base: Date) -> Date {
            let comps = cal.dateComponents([.year, .month], from: base)
            let first = cal.date(from: comps)!
            let last = cal.range(of: .day, in: .month, for: first)!.count
            return cal.date(byAdding: .day, value: min(max(1, payday), last) - 1, to: first)!
        }
        var t = target(today)
        if t < today { t = target(cal.date(byAdding: .month, value: 1, to: today)!) }
        return cal.dateComponents([.day], from: today, to: t).day ?? 0
    }

    static func status(_ c: WorkConfig, at now: Date) -> WorkStatus {
        let day = cal.startOfDay(for: now)
        let cur = now.timeIntervalSince(day) / 60
        let s = Double(minutes(c.start)), e = Double(minutes(c.end))
        let ls = Double(minutes(c.lunchStart)), le = Double(minutes(c.lunchEnd))
        let isWorkday = c.workdays.contains(cal.component(.weekday, from: now))
        let h = hourly(c, now)

        var worked = 0.0
        if isWorkday {
            worked = max(0, overlap(s, e, s, cur) - overlap(ls, le, s, min(cur, e)))
        }
        let phase: Phase
        if !isWorkday { phase = .off }
        else if cur < s { phase = .before }
        else if cur >= e { phase = .done }
        else if cur >= ls && cur < le { phase = .lunch }
        else { phase = .work }

        let daily = dailyMinutes(c)
        var goalDays: Int? = nil
        if c.goalPrice > 0, h > 0, daily > 0 {
            goalDays = Int(ceil(Double(c.goalPrice) / (h * daily / 60)))
        }
        return WorkStatus(
            phase: phase, hourly: h, earned: h * worked / 60,
            endDate: day.addingTimeInterval(e * 60),
            startDate: day.addingTimeInterval(s * 60),
            progress: e > s ? min(1, max(0, (cur - s) / (e - s))) : 0,
            paydayIn: daysToPayday(c.payday, now),
            goalDays: goalDays)
    }

    static func won(_ v: Double) -> String {
        let f = NumberFormatter(); f.numberStyle = .decimal
        return "₩" + (f.string(from: NSNumber(value: Int(v.rounded(.down)))) ?? "0")
    }
}
