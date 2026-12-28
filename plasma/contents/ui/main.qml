pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Layouts
import QtQuick.Dialogs as Dialogs
import QtMultimedia as Media
import "Alarm.js" as Alarm
import org.kde.kirigami as Kirigami
import org.kde.plasma.plasmoid
import org.kde.plasma.core as Core
import org.kde.plasma.components as PC
import org.kde.plasma.plasma5support as Support
import org.kde.notification as Notifications
import "Streets.js" as Streets

PlasmoidItem {
    id: root
    readonly property string command: 'node "$HOME/.local/share/plasma/plasmoids/com.kennowtech.curbside/contents/ui/report.cjs"'
    readonly property var routes: ["Wednesday", "Thursday", "Friday"]
    readonly property string day: Plasmoid.configuration.routeDay
    property var report: null
    property bool error: false
    readonly property var pickup: report && report.days[day] ? report.days[day][0] : null
    readonly property var bulk: report ? report.days.Thursday[0] : null
    readonly property var bookable: report ? report.days.Thursday.find(b => !b.closed) : null
    readonly property string title: error ? "Calendar unavailable" : !day ? "Pick your usual day" :
        !report ? "Checking schedule…" : pickup ? pickup.carts : "Waiting for new dates"
    readonly property string detail: error ? "Check Node.js and the widget installation." : pickup ?
        pickup.when + " · by 5 AM" : day ? "Check the Village schedule for the next date." : "Choose a weekday or find your zone below."
    readonly property string bulkText: "Bulk pickup · " + (bulk ? bulk.when : "Awaiting dates")
    readonly property string iconKind: !day ? "choose" : !pickup || pickup.recycling === null ? "unknown" :
        pickup.recycling ? "both" : "trash"
    preferredRepresentation: Plasmoid.formFactor === Core.Types.Planar ? fullRepresentation : compactRepresentation
    toolTipMainText: "Curbside · " + title
    toolTipSubText: detail + "\n" + bulkText
    function refresh() { reader.connectSource(command) }
    property bool checking: false
    property string updateMessage: ""
    function checkNow() {
        if (checking) return
        checking = true
        updateMessage = "Checking for updates…"
        reader.connectSource(command + " --check-now")
    }
    function sync() {
        if (checking) return
        const cfg = Plasmoid.configuration
        if (cfg.autoCalendar || cfg.autoSoftware)
            reader.connectSource(command + " --sync" + (cfg.autoCalendar ? "" : " --skip-calendar") +
                (cfg.autoSoftware ? " --install-software" : ""))
    }
    property string audioStatus: ""
    readonly property var soundKeys: Object.keys(Alarm.tones)
    function playTone() {
        const cfg = Plasmoid.configuration
        const sound = cfg.alertSound
        audioStatus = ""
        player.stop()
        if (sound === "silent") return
        if (sound === "custom" && !/^file:\/\/\/.*\.(wav|mp3|ogg|flac|m4a)$/i.test(cfg.audioFile)) {
            audioStatus = "Choose a local audio file."
            return
        }
        if (!soundKeys.includes(sound)) return
        player.source = sound === "custom" ? cfg.audioFile : Qt.resolvedUrl(sound + ".wav")
        player.play()
        limit.restart()
    }
    Media.MediaPlayer {
        id: player
        audioOutput: Media.AudioOutput { volume: 0.75 }
        onErrorOccurred: {
            root.audioStatus = "Audio unavailable. Check your file."
            if (String(source).endsWith("/chime.wav")) return
            Qt.callLater(function() { player.source = Qt.resolvedUrl("chime.wav"); player.play() })
        }
    }
    Timer { id: limit; interval: 30000; onTriggered: player.stop() }
    Dialogs.FileDialog {
        id: picker
        title: "Choose a reminder sound"
        nameFilters: ["Audio files (*.wav *.mp3 *.ogg *.flac *.m4a)"]
        onAccepted: {
            Plasmoid.configuration.audioFile = selectedFile.toString()
            Plasmoid.configuration.alertSound = "custom"
            root.audioStatus = ""
        }
    }
    function remind() {
        if (!report) return
        const minute = report.minute + Math.floor(Date.now()/60000) - report.stamp
        const cfg = Plasmoid.configuration
        let ring = false
        if (pickup && Alarm.due(cfg.cartReminder,minute,cfg.cartMinute,report.tomorrow,pickup.date,cfg.lastCartNotice)) {
            carts.text = pickup.carts + " · tomorrow by 5 AM"
            notifier.connectSource(pickup.carts === "Trash only" ? notifier.trash :
                pickup.carts === "Trash + recycling" ? notifier.both : notifier.unknown)
            cfg.lastCartNotice = pickup.date
            ring = true
        }
        if (bookable && Alarm.due(cfg.bulkReminder,minute,cfg.bulkMinute,report.tomorrow,bookable.deadline,cfg.lastBulkNotice)) {
            booking.text = "Buy one sticker per item by noon tomorrow for " + bookable.pickup + "."
            notifier.connectSource(notifier.bulk)
            cfg.lastBulkNotice = bookable.deadline
            ring = true
        }
        if (ring) playTone()
    }
    // Only literal commands. No calendar, file or preference text enters the shell.
    Support.DataSource {
        id: notifier
        engine: "executable"
        readonly property string base: "notify-send -a Curbside -h boolean:suppress-sound:true "
        readonly property string cart: base + "-i user-trash 'Curbside' "
        readonly property string trash: cart + "'Trash only · tomorrow by 5 AM'"
        readonly property string both: cart + "'Trash + recycling · tomorrow by 5 AM'"
        readonly property string unknown: cart + "'Trash · confirm recycling · tomorrow by 5 AM'"
        readonly property string bulk: base + "-i view-calendar 'Curbside · Bulk pickup' 'Buy one sticker per item by noon tomorrow for the next bulk pickup.'"
        onNewData: (source, data) => {
            notifier.disconnectSource(source)
            if (data["exit code"] !== 0) {
                if (source === notifier.bulk) booking.sendEvent()
                else carts.sendEvent()
            }
        }
    }
    Notifications.Notification { id: releaseNotice; eventId: "notification"; title: "Curbside update"; iconName: "system-software-update"; autoDelete: false }
    Notifications.Notification { id: carts; eventId: "notification"; title: "Curbside"; iconName: "user-trash"; autoDelete: false }
    Notifications.Notification { id: booking; eventId: "notification"; title: "Curbside · Bulk pickup"; iconName: "view-calendar"; autoDelete: false }
    Support.DataSource {
        id: reader
        engine: "executable"
        onNewData: (source, data) => {
            reader.disconnectSource(source)
            if (source === root.command + " --check-now") {
                root.checking = false
                try {
                    const result = JSON.parse(data.stdout)
                    root.updateMessage = result.failed ? "Couldn’t verify updates. Try again." :
                        result.softwareFailed ? "Widget update failed. Try again." :
                        result.installed !== Alarm.version ? "Installed " + result.installed + " · loads at next login" :
                        result.available ? "" : "Up to date · " + result.installed
                } catch (err) { root.updateMessage = "Couldn’t check for updates." }
            }
            if (source !== root.command) { root.refresh(); return }
            try {
                const value = JSON.parse(data.stdout)
                if (!value.days || !value.today) throw Error("Missing dates")
                root.report = value
                if (value.available && !Plasmoid.configuration.autoSoftware &&
                    Plasmoid.configuration.notifiedVersion !== value.available) {
                    Plasmoid.configuration.notifiedVersion = value.available
                    releaseNotice.text = "Curbside " + value.available + " is available. Open the widget for the GitHub release."
                    releaseNotice.sendEvent()
                }
                root.error = false
                root.remind()
            } catch (e) {
                root.error = true
                root.report = null
                console.warn("Curbside report unavailable", data["exit code"])
            }
        }
    }
    Component.onCompleted: { refresh(); sync() }
    onExpandedChanged: if (root.expanded) root.refresh()
    Timer {
        interval: Plasmoid.configuration.cartReminder || Plasmoid.configuration.bulkReminder ? 2000 : 15000
        repeat: true
        running: true
        property int slot: Math.floor(Date.now()/1800000)
        onTriggered: {
            const current = Math.floor(Date.now()/1800000)
            if (slot !== current) {
                slot = current
                root.refresh()
                root.sync()
            } else if (root.report && Math.floor(Date.now()/1800000) === Math.floor(root.report.stamp/30)) root.remind()
        }
    }
    compactRepresentation: PC.ToolButton {
        implicitWidth: Kirigami.Units.iconSizes.medium
        Layout.minimumWidth: implicitWidth
        icon.source: Qt.resolvedUrl(root.iconKind + ".png")
        icon.color: "transparent"
        icon.width: Kirigami.Units.iconSizes.medium
        icon.height: Kirigami.Units.iconSizes.medium
        Accessible.name: root.toolTipMainText + " " + root.detail
        onClicked: root.expanded = !root.expanded
    }
    fullRepresentation: ColumnLayout {
        id: content
        Layout.minimumWidth: Kirigami.Units.gridUnit * 19
        Layout.preferredWidth: Kirigami.Units.gridUnit * 22
        Layout.minimumHeight: Kirigami.Units.gridUnit * 21
        Layout.preferredHeight: Kirigami.Units.gridUnit * 25
        spacing: Kirigami.Units.smallSpacing
        RowLayout {
            Layout.fillWidth: true
            PC.Label { text: "Curbside"; font.bold: true; Layout.fillWidth: true }
            PC.ToolButton {
                id: info
                text: "About · " + Alarm.version
                checkable: true
                onClicked: settings.visible = false
            }
            PC.ToolButton {
                icon.name: "view-refresh"
                enabled: !root.checking
                Accessible.name: "Check for updates"
                PC.ToolTip.text: "Check for updates and install"
                PC.ToolTip.visible: hovered
                onClicked: root.checkNow()
            }
            PC.ToolButton {
                icon.name: "configure"
                checkable: true
                checked: settings.visible
                Accessible.name: "Reminders and calendar"
                onClicked: { info.checked = false; settings.visible = !settings.visible }
            }
        }
        PC.Button {
            visible: !!root.report && !!root.report.available
            text: "View " + (root.report && root.report.available || "") + " on GitHub ↗"
            onClicked: Qt.openUrlExternally("https://github.com/seeknknow/curbside/releases")
        }
        PC.Label {
            visible: root.updateMessage.length > 0
            text: root.updateMessage
            Layout.fillWidth: true
            wrapMode: Text.Wrap
        }
        RowLayout {
            visible: !info.checked && !settings.visible && !lookup.checked
            Layout.topMargin: Kirigami.Units.smallSpacing
            Layout.bottomMargin: Kirigami.Units.smallSpacing
            Layout.fillWidth: true
            spacing: Kirigami.Units.largeSpacing
            Image {
                source: Qt.resolvedUrl(root.iconKind + "-scene.png")
                Layout.preferredWidth: Kirigami.Units.gridUnit * 4
                Layout.preferredHeight: Layout.preferredWidth
                mipmap: true
            }
            ColumnLayout {
                Layout.fillWidth: true
                Kirigami.Heading { text: root.title; level: 2; font.bold: true; Layout.fillWidth: true; wrapMode: Text.Wrap }
                PC.Label { text: root.detail; Layout.fillWidth: true; wrapMode: Text.Wrap; font.bold: true }
            }
        }
        ColumnLayout {
            visible: info.checked
            Layout.fillWidth: true
            Kirigami.Heading { text: "Curbside " + Alarm.version; level: 2 }
            PC.Label {
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                text: "Made by KennowTech in Greenville, Wisconsin, with help from open-source contributors.\n\nFree of charge and obligation · MIT license. Independent of the Village of Greenville."
            }
            PC.Button { text: "Check for updates"; enabled: !root.checking; onClicked: root.checkNow() }
            PC.Button { text: "Curbside website ↗"; onClicked: Qt.openUrlExternally("https://apps.kennowtech.com/curbside/") }
            PC.Button { text: "Source on GitHub ↗"; onClicked: Qt.openUrlExternally("https://github.com/seeknknow/curbside") }
            PC.Button { text: "Back to pickup"; onClicked: info.checked = false }
        }
        // Keep the street finder compact on short panels.
        Kirigami.Separator { Layout.fillWidth: true }
        ColumnLayout {
            visible: !info.checked && !settings.visible
            Layout.fillWidth: true
            RowLayout {
                Layout.fillWidth: true
                Repeater {
                    model: root.routes
                    PC.Button {
                        required property string modelData
                        Layout.fillWidth: true
                        text: modelData
                        checked: root.day === modelData
                        icon.name: root.day === modelData ? "emblem-ok-symbolic" : ""
                        onClicked: { Plasmoid.configuration.routeDay = modelData; lookup.checked = false }
                    }
                }
            }
            PC.ToolButton {
                id: lookup
                text: "Help me find my day · offline"
                icon.name: "edit-find"
                checkable: true
            }
            ColumnLayout {
                visible: lookup.checked
                Layout.fillWidth: true
                PC.ComboBox {
                    id: street
                    Layout.fillWidth: true
                    Accessible.name: "Street"
                    model: ["Choose a street"].concat(Object.keys(Streets.index).sort())
                    onActivated: block.currentIndex = block.count === 2 ? 1 : 0
                }
                PC.ComboBox {
                    id: block
                    Layout.fillWidth: true
                    Accessible.name: "Block and street side"
                    visible: street.currentIndex > 0 && count > 2
                    model: ["Choose a block"].concat(Object.keys(Streets.index[street.currentText] || {}))
                    readonly property string found: currentIndex > 0 ? (Streets.index[street.currentText] || {})[currentText] || "" : ""
                }
                PC.Button {
                    visible: root.routes.includes(block.found)
                    text: "Use " + block.found
                    onClicked: { Plasmoid.configuration.routeDay = block.found; lookup.checked = false }
                }
                PC.Label {
                    text: block.found === "Unknown" ? "Confirm with Public Works · 920-757-7276" : "Only your collection day is saved."
                    Layout.fillWidth: true
                    wrapMode: Text.Wrap
                }
            }
            ColumnLayout {
                visible: !lookup.checked
                Layout.fillWidth: true
                PC.Label {
                    visible: !!root.pickup
                    text: root.pickup && root.report.days[root.day].length > 1 ?
                        "Next · " + root.report.days[root.day][1].pickup + " · " + root.report.days[root.day][1].carts :
                        "New dates will appear here once verified."
                    opacity: 0.85
                    Layout.fillWidth: true
                    wrapMode: Text.Wrap
                }
                Kirigami.Separator { Layout.fillWidth: true }
                Kirigami.Heading { level: 3; font.bold: true; text: root.bulkText; Layout.fillWidth: true; wrapMode: Text.Wrap }
                PC.Label {
                    text: (root.bulk && root.bulk.closed ? "Booking closed for " + root.bulk.pickup + ".\n" : "") +
                        (root.bookable ? "Book " + root.bookable.pickup + " by noon " + root.bookable.bookBy + "." : "No open booking dates.") +
                        "\nOne prepaid sticker per item at Village Hall."
                    wrapMode: Text.Wrap
                    Layout.fillWidth: true
                }
            }
        }
        ColumnLayout {
            id: settings
            visible: false
            Layout.fillWidth: true
            PC.CheckBox {
                text: "Carts · day before pickup"
                checked: Plasmoid.configuration.cartReminder
                onToggled: Plasmoid.configuration.cartReminder = checked
            }
            TimeChoice {
                title: "Carts"
                Layout.fillWidth: true
                minute: Plasmoid.configuration.cartMinute
                onChosen: value => Plasmoid.configuration.cartMinute = value
            }
            PC.CheckBox {
                text: "Bulk booking · Tuesday"
                checked: Plasmoid.configuration.bulkReminder
                onToggled: Plasmoid.configuration.bulkReminder = checked
            }
            TimeChoice {
                title: "Bulk"
                Layout.fillWidth: true
                minute: Plasmoid.configuration.bulkMinute
                onChosen: value => Plasmoid.configuration.bulkMinute = value
            }
            RowLayout {
                Layout.fillWidth: true
                PC.ComboBox {
                    id: soundBox
                    Layout.fillWidth: true
                    Accessible.name: "Alert sound"
                    model: root.soundKeys.map(k => Alarm.tones[k])
                    currentIndex: root.soundKeys.indexOf(Plasmoid.configuration.alertSound)
                    onActivated: index => {
                        player.stop()
                        root.audioStatus = ""
                        const sound = root.soundKeys[index]
                        if (sound === "custom") {
                            currentIndex = root.soundKeys.indexOf(Plasmoid.configuration.alertSound)
                            picker.open()
                        } else Plasmoid.configuration.alertSound = sound
                    }
                }
                PC.ToolButton {
                    icon.name: "document-open"
                    Accessible.name: "Choose local audio"
                    onClicked: picker.open()
                }
                PC.ToolButton {
                    icon.name: player.playing ? "media-playback-stop" : "media-playback-start"
                    text: player.playing ? "Stop" : "Test"
                    enabled: Plasmoid.configuration.alertSound !== "silent"
                    onClicked: player.playing ? player.stop() : root.playTone()
                }
            }
            PC.Label {
                Layout.fillWidth: true
                visible: text.length > 0
                elide: Text.ElideMiddle
                textFormat: Text.PlainText
                text: root.audioStatus || (Plasmoid.configuration.alertSound === "custom" ? Plasmoid.configuration.audioFile.split("/").pop() : "")
            }
            PC.CheckBox {
                text: "Update calendar automatically"
                checked: Plasmoid.configuration.autoCalendar
                onToggled: { Plasmoid.configuration.autoCalendar = checked; root.sync() }
            }
            PC.CheckBox {
                text: "Install widget updates automatically"
                checked: Plasmoid.configuration.autoSoftware
                onToggled: { Plasmoid.configuration.autoSoftware = checked; root.sync() }
            }
            PC.Label {
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                text: root.report ? "Curbside " + Alarm.version + " · Calendar through " + root.report.coverage + " · " +
                    (root.report.revision ? "Revision " + root.report.revision : "Bundled dates") +
                    (root.report.installed && root.report.installed !== Alarm.version ? "\nWidget " + root.report.installed + " installed · loads at next login" : "") +
                    (root.report.softwareFailed ? "\nWidget update failed · retrying daily" : "") +
                    (root.report.failed && Plasmoid.configuration.autoCalendar ? "\nUpdate feed unavailable" : "") : root.title
            }
            PC.Label { text: "Central time · Audio plays for up to 30 seconds"; opacity: 0.8 }
            PC.ToolButton {
                text: "Support Curbside (optional) ↗"
                font.pointSize: Kirigami.Theme.smallFont.pointSize
                onClicked: Qt.openUrlExternally("https://apps.kennowtech.com/curbside/donate/")
            }
        }
        Item { Layout.fillHeight: true }
        PC.ToolButton {
            visible: !info.checked && !settings.visible
            text: "Village calendar and pickup rules"
            icon.name: "internet-web-browser"
            onClicked: Qt.openUrlExternally("https://www.greenvillewi.gov/department/garbage_and_recycling.php")
        }
    }
}
