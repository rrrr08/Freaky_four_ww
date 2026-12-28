const mongoose=require('mongoose');

const newsSchema=new mongoose.Schema({
    title:
    {
        type:String,
        required:true
    },
    image:
    {
        type:String,
        required:true
    },
    description:
    {
        type:String,
        required:true
    },
    /** Full article. Falls back to the description when empty. */
    content:
    {
        type:String,
        default:''
    },
    date:
    {
        type:Date,
        required:true
    },
    category:
    {
        type:String,
        required:true
    }
    
});

const News=mongoose.model('News',newsSchema);
module.exports=News;