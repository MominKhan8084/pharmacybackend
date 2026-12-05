const mongoose = require('mongoose');

const UserSchema = mongoose.Schema({
    name : {
        type : String,
        required : true
    },
    email : {
        type : String,
        required : true
    },
    contact : {
        type : String,
        required : true
    },
    password : {
        type : String,
        required : true
    },
    role : {
        type : String,
        enum: ["customer", "seller"],
        required : true
    },
    favorites: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "medicines"
    }]
});
const UserModel = mongoose.model('users', UserSchema);
module.exports = UserModel;