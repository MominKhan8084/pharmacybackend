const mongoose = require("mongoose");
const ComplainSchema = new mongoose.Schema({
    name: {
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
});
const ComplainModel = mongoose.model("Complain", ComplainSchema);
module.exports = ComplainModel;