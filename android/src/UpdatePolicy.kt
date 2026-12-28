package com.kennowtech.curbside

data class UpdatePolicy(val calendar:Boolean, val software:Boolean, val manual:Boolean=false){
    val check get()=calendar || software || manual
    val dates get()=calendar || manual
    val install get()=software && !manual
}
