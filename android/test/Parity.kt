package com.kennowtech.curbside

import java.time.LocalDate

fun main(){
    for(calendar in listOf(false,true))for(software in listOf(false,true))for(manual in listOf(false,true)){
        val policy=UpdatePolicy(calendar,software,manual)
        check(policy.check==(calendar||software||manual))
        check(policy.dates==(calendar||manual))
        check(policy.install==(software&&!manual))
    }
    fun dates()=readln().split(",").toSet()
    val plans=listOf(2026,2027).associateWith { YearPlan(dates(),dates(),dates()) }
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
    check(count==2193)
    val jan2=LocalDate.parse("2027-01-02")
    val eve=trigger(jan2,1380)
    val friday=pickups(plans,"Friday",eve)
    check(friday.first().date==jan2 && friday.first().recycling==false)
    check(friday[1].date==LocalDate.parse("2027-01-08") && friday[1].recycling==true)
    check(reminderState(jan2,1380,eve,null)==ReminderState.DUE)
    check(reminderState(jan2,1380,eve,jan2.toString())==ReminderState.SKIP)
    check(trigger(friday[1].date,1380)>eve)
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
