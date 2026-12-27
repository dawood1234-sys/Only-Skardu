import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"
import crypto from "crypto"

const userSchema = new mongoose.Schema({
    name : {
        type : String,
        required : true,
        trim: true,
        maxlength: 100
    },
    email : {
        type : String,
        required : true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    password : {
        type : String,
        required : true,
        minlength: 8,
    },
    role : {
        type : String,
        enum: ["customer", "admin", "superAdmin"],
        default : "customer"
    },
    profile : {
        public_id : {
            type : String,
            default: ""
        },
        url : {
            type : String,
            default: ""
        }
    },
    resetPasswordToken : String,
    resetPasswordExpire : Date,
}, {
    timestamps : true
})

userSchema.pre("save", async function (){
    if (this.isModified("password")) {
        this.password = await bcrypt.hash(this.password, 10);
    }
})

userSchema.methods.comparePassword = async function (enteredPassword){
    return await bcrypt.compare(enteredPassword, this.password)
}

userSchema.methods.getResetPasswordToken = function(){
    const token = crypto.randomBytes(20).toString("hex")
    this.resetPasswordToken = crypto.createHash("sha256").update(token).digest("hex");
    this.resetPasswordExpire = Date.now() + 30 * 60 * 1000;
    return token;
}

userSchema.methods.getJWTToken = function (){
    return jwt.sign({id : this._id}, process.env.JWT_SECRET_KEY, {expiresIn : "7d"})
}

const User = mongoose.model("User", userSchema);
export default User;
