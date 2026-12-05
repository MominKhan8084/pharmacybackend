const mongoose = require("mongoose");

const OrderSchema = new mongoose.Schema({
    order_group_id: {
        type: String,
        required: true
    },
    customer_id: {
        type: String,
        required: true
    },
    customer_name: {
        type: String,
        required: true
    },
    medicine_id: {
        type: String,
        required: true
    },
    seller_id: {
        type: String,
        required: true
    },
    medicine_name: {
        type: String,
        required: true
    },
    medicine_image: {
        type: String,
        default: ""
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
    delivery: {
        firstName: { type: String, required: true },
        lastName: { type: String, required: true },
        email: { type: String, required: true },
        contactNumber: { type: String, required: true },
        address: { type: String, required: true }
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