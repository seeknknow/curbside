package com.kennowtech.curbside

import java.time.*
import java.time.format.DateTimeFormatter
import java.util.Locale

val central: ZoneId = ZoneId.of("America/Chicago")
val weekdays=listOf("Wednesday","Thursday","Friday")
fun LocalDate.shortDate():String = format(DateTimeFormatter.ofPattern("EEE, MMM d",Locale.US))
fun clock(minute:Int):String = LocalTime.ofSecondOfDay(minute*60L).format(DateTimeFormatter.ofPattern("h:mm a",Locale.US))
data class YearPlan(val shifts:Set<String>,val both:Set<String>,val uncertain:Set<String>)
data class Pickup(val normal:LocalDate,val date:LocalDate,val recycling:Boolean?) {
    val carts get()=when(recycling){true->"Trash + recycling"; false->"Trash only"; null->"Confirm recycling"}
    val deadline get()=normal.minusDays(1).atTime(12,0).atZone(central)
    val label get()=date.shortDate()+if(date!=normal)" · holiday shift" else ""
}
fun pickups(plans:Map<Int,YearPlan>,day:String,now:ZonedDateTime):List<Pickup>{
    val index=weekdays.indexOf(day)
    if(index<0)return emptyList()
    val today=now.withZoneSameInstant(central).toLocalDate()
    return (-1L..34L).mapNotNull { delta ->
        val d=today.plusDays(delta)
        if(d.dayOfWeek.value!=index+3)return@mapNotNull null
        val plan=plans[d.year]?:return@mapNotNull null
        val actual=if(d.toString() in plan.shifts)d.plusDays(1) else d
        if(actual<today)return@mapNotNull null
        Pickup(d,actual,if(d.toString() in plan.uncertain)null else d.minusDays(index.toLong()).toString() in plan.both)
    }
}
fun trigger(target:LocalDate,minute:Int)=target.minusDays(1).atStartOfDay().plusMinutes(minute.toLong()).atZone(central)

// Shared decision for the alarm receiver and foreground refresh.
enum class ReminderState { SKIP, FUTURE, DUE }
fun reminderState(target:LocalDate,minute:Int,now:ZonedDateTime,last:String?):ReminderState{
    if(target<=now.withZoneSameInstant(central).toLocalDate()||last==target.toString())return ReminderState.SKIP
    return if(trigger(target,minute)>now)ReminderState.FUTURE else ReminderState.DUE
}
