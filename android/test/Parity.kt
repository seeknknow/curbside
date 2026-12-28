package com.kennowtech.curbside

import java.time.LocalDate

fun main(){
    fun dates()=readln().split(",").toSet()
    val plans=mapOf(2026 to YearPlan(dates(),dates(),dates()))
    var count=0
    generateSequence(::readLine).forEach { line ->
        val (day,date,expected)=line.split('|')
        val now=LocalDate.parse(date).atTime(10,0).atZone(central)
        val actual=pickups(plans,day,now).joinToString(","){
            check(it.deadline.hour==12)
            "${it.normal}:${it.date}:${it.recycling}:${it.deadline.toLocalDate()}"
        }
        check(actual==expected){"$day $date $expected vs $actual"}
        count++
    }
    check(count==1098)
    check(clock(1380)=="11:00 PM")
    check(trigger(LocalDate.parse("2026-12-31"),1380).toInstant().toString()=="2026-12-31T05:00:00Z")
    val day=LocalDate.parse("2026-12-31")
    val alarm=trigger(day,1380)
    check(reminderState(day,1380,alarm.minusSeconds(1),null)==ReminderState.FUTURE)
    check(reminderState(day,1380,alarm,null)==ReminderState.DUE)
    check(reminderState(day,1380,alarm.plusMinutes(1),day.toString())==ReminderState.SKIP)
    check(reminderState(day,1380,day.atStartOfDay(central),null)==ReminderState.SKIP)
    println("$count route/date comparisons and Central alarm checks passed")
}
