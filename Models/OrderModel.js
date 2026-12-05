const mongoose = require("mongoose");
const OrderSchema = new mongoose.Schema({
    customer_id: {
        type: String,
        required: true
    },
    medicine_id: {
        type: String,
        required: true
    },
    medicine_name: {
        type: String,
        required: true
    },
    quantity: {
        type: Number,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    total_price: {
        type: Number,
        required: true
    },
    order_status: {
        type: String,
        default: "Pending"
    },
    order_date: {
        type: Date,
        default: Date.now
    }
});
const OrderModel = mongoose.model("Order", OrderSchema);
module.exports = OrderModel;