const mongoose = require("mongoose");

const MedicineSchema = mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        min: 0.01,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    stock: {
        type: Number,
        min: 0,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    manufacturer: {
        type: String,
        default: ""
    },
    image: {
        type: String,
        required: true
    },
    seller_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    enroll_user_id: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        default: null
    }]
})

const MedicineModel = mongoose.model("medicines", MedicineSchema);
module.exports = MedicineModel;