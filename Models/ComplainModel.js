const mongoose = require("mongoose");

const ComplainSchema = mongoose.Schema({
    customer_id: {
        type: String,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    complaint_type: {
        type: String,
        required: true
    },
    order_id: {
        type: String,
        default: ""
    },
    subject: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    reply: {
        type: String,
        default: null
    },
    status: {
        type: String,
        enum: ["Pending", "In Progress", "Resolved"],
        default: "Pending"
    }
})

const ComplainModel = mongoose.model("Complain", ComplainSchema);
module.exports = ComplainModel;