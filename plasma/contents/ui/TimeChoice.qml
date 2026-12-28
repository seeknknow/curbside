import QtQuick
import QtQuick.Layouts
import org.kde.plasma.components as PC

RowLayout {
    id: editor
    required property int minute
    required property string title
    signal chosen(int value)
    function change() {
        chosen(((hour.currentIndex + 1) % 12 + period.currentIndex * 12)*60 + mins.currentIndex)
    }
    PC.ComboBox {
        id: hour
        Layout.fillWidth: true
        Accessible.name: editor.title + " hour"
        model: ["1","2","3","4","5","6","7","8","9","10","11","12"]
        currentIndex: (Math.floor(editor.minute/60)+11)%12
        onActivated: editor.change()
    }
    PC.Label { text: ":" }
    PC.ComboBox {
        id: mins
        Layout.fillWidth: true
        Accessible.name: editor.title + " minute"
        model: Array.from({length:60}, (_,i) => String(i).padStart(2,"0"))
        currentIndex: editor.minute%60
        onActivated: editor.change()
    }
    PC.ComboBox {
        id: period
        Layout.fillWidth: true
        Accessible.name: editor.title + " AM or PM"
        model: ["AM","PM"]
        currentIndex: editor.minute>=720 ? 1 : 0
        onActivated: editor.change()
    }
}
