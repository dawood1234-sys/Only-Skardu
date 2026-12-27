import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    title : {
        type : String,
        required : true,
        trim: true,
        maxlength: 160
    },
    description : {
        type : String,
        required : true,
        maxlength: 5000
    },
    price : {
        type : Number,
        required : true,
        min: 0
    },
    category : {
        type : String,
        required : true,
        trim: true,
        maxlength: 100
    },
    images : [
        {
            public_id : {
                type : String,
                required : true
            },
            url : {
                type : String,
                required : true
            }
        }
    ],
    stocks : {
        type : Number,
        default : 1,
        min: 0,
        validate: Number.isInteger,
    },
    discountPrice: { type: Number, min: 0, default: null },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    featured: { type: Boolean, default: false },
    unitsSold: { type: Number, min: 0, default: 0 },
},{
    timestamps : true
})

const Product = mongoose.model("Product", productSchema);
export default Product;