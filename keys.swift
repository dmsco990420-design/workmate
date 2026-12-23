import CoreGraphics
import Foundation
for a in CommandLine.arguments.dropFirst() { let k = CGKeyCode(Int(a)!); CGEvent(keyboardEventSource: nil, virtualKey: k, keyDown: true)?.post(tap: .cghidEventTap); usleep(60000); CGEvent(keyboardEventSource: nil, virtualKey: k, keyDown: false)?.post(tap: .cghidEventTap); usleep(90000) }
