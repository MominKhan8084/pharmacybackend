const mongoose = require ('mongoose')
const conn = mongoose.connect("mongodb://localhost:27017/pharmacy")

if(conn){
    console.log("Database connected")
}
else{
    console.log("Database not connected")
}