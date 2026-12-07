const mongoose = require("mongoose");
const MedicineSchema = mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    price: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    image: {
        type: String,
        required: true
    },
    enroll_user_id: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        default: null
    }]
});
const MedicineModel = mongoose.model("medicines", MedicineSchema);
module.exports = MedicineModel;