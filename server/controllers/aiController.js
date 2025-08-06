import OpenAI from "openai";
import { sql } from "../configs/db.js";
import { clerkClient } from "@clerk/express";
import axios from "axios";
import {v2 as cloudinary} from "cloudinary";
import fs from 'fs';
import pdf from "pdf-parse/lib/pdf-parse.js";

const AI = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/"
});

// Generate Articles 
export const generateArticle=async(req,res)=>{
    try {
        const {userId}=req.auth();
        const {prompt,length}=req.body;

        const plan=req.plan;
        const free_usuage=req.free_usuage;

        if(plan!=='premium' && free_usuage>=10){
            return res.json({success:false,message:"Limit reached upgrade to continue"});
        }
        const response = await AI.chat.completions.create({
            model: "gemini-2.0-flash",
            messages: [
                {
                    role: "user",
                    content:prompt,
                },
            ],
            temperature:0.7,
            max_tokens:length,
        });
        const content=response.choices[0].message.content;

        await sql` INSERT INTO creations (user_id ,prompt , content ,type) VALUES(${userId},${prompt},${content},'article')`;

        if(plan!=='premium'){
            await clerkClient.users.updateUserMetadata(userId,{
                privateMetadata:{
                    free_usuage:free_usuage+1,
                }
            });
        }
        res.json({success:true,content});

    } catch (error) {
        res.json({success:false,message:error.message});
    }
}

// Generate BlogTitles 

export const generateBlogTitle=async(req,res)=>{
    try {
        const {userId}=req.auth();
        const {prompt}=req.body;

        const plan=req.plan;
        const free_usuage=req.free_usuage;

        if(plan!=='premium' && free_usuage>=10){
            return res.json({success:false,message:"Limit reached upgrade to continue"});
        }
        const response = await AI.chat.completions.create({
            model: "gemini-2.0-flash",
            messages: [
                {
                    role: "user",
                    content:prompt,
                },
            ],
            temperature:0.7,
            max_tokens:100,
        });
        const content=response.choices[0].message.content;

        await sql` INSERT INTO creations (user_id ,prompt , content ,type) VALUES(${userId},${prompt},${content},'blog-title')`;

        if(plan!=='premium'){
            await clerkClient.users.updateUserMetadata(userId,{
                privateMetadata:{
                    free_usuage:free_usuage+1,
                }
            });
        }
        res.json({success:true,content});

    } catch (error) {
        res.json({success:false,message:error.message});
    }
}

// Generate Image 
export const generateImage=async(req,res)=>{
    try {
        const {userId}=req.auth();
        const {prompt,publish}=req.body;

        const plan=req.plan;

        if(plan!=='premium'){
            return res.json({success:false,message:"Limit reached upgrade to continue"});
        }
        
        const formData = new FormData()
        formData.append('prompt', prompt);

        const {data}=await axios.post('https://clipdrop-api.co/text-to-image/v1',formData,{
            headers:{
                'x-api-key':process.env.CLIPDROP_API_KEY,
            },
            responseType:'arraybuffer',
        })

        const base64Image=`data:image/png;base64,${Buffer.from(data,'binary').toString('base64')}`;

        const {secure_url}=await cloudinary.uploader.upload(base64Image);

        await sql` INSERT INTO creations (user_id ,prompt , content ,type, publish) VALUES(${userId},${prompt},${secure_url},'image',${publish??false})`;

        res.json({success:true,secure_url});

    } catch (error) {
        res.json({success:false,message:error.message});
    }
}

// Remove Background 
export const removeImageBackground=async(req,res)=>{
    try {
        const {userId}=req.auth();
        const image =req.file;
        const plan=req.plan;

        if(plan!=='premium'){
            return res.json({success:false,message:"Limit reached upgrade to continue"});
        }
        

        const {secure_url}=await cloudinary.uploader.upload(image.path,{
            transformation:[{
                effect:'background_removal',
                background_removal:'Remove background from image',
            }]
        });

        await sql` INSERT INTO creations (user_id ,prompt , content ,type) VALUES(${userId},'Remove background from image',${secure_url},'image')`;

        res.json({success:true,secure_url});

    } catch (error) {
        res.json({success:false,message:error.message});
    }
}

// Remove Object 
export const removeImageObject=async(req,res)=>{
    try {
        const {userId}=req.auth();
        const image=req.file;
        const{object}=req.body;
        const plan=req.plan;

        if(plan!=='premium'){
            return res.json({success:false,message:"Limit reached upgrade to continue"});
        }
        

        const {public_id}=await cloudinary.uploader.upload(image.path);
        const imageUrl=await cloudinary.url(public_id,{
            transformation:[{effect:`gen_remove:${object}`}],
            resource_type:'image',
        });

        await sql` INSERT INTO creations (user_id ,prompt , content ,type) VALUES(${userId},${`Remove ${object} from image`},${imageUrl},'image')`;

        res.json({success:true,imageUrl});

    } catch (error) {
        res.json({success:false,message:error.message});
    }
}

// Review Resume 
export const resumeReview=async(req,res)=>{
    try {
        const {userId}=req.auth();
        const resume=req.file;
        const plan=req.plan;

        if(plan!=='premium'){
            return res.json({success:false,message:"Limit reached upgrade to continue"});
        }
        
        if(resume.size>5*1024*1024){
            return res.json({success:false,message:'Resume file size exceeds allowed size (5MB).'});
        }
        //Using File System to create data buffer\
        const dataBuffer=fs.readFileSync(resume.path);

        //For parsing data from the pdf using pdf-parser

        const pdfData=await pdf(dataBuffer);

        const prompt=`Review the following resume and provide constructive feedback on its strenghts , weakness , and areas for improvement.Resume content :\n\n${pdfData.text}`;

        //Using gemini to review the resume by giving the prompt 
        const response = await AI.chat.completions.create({
            model: "gemini-2.0-flash",
            messages: [
                {
                    role: "user",
                    content:prompt,
                },
            ],
            temperature:0.7,
            max_tokens:1000,
        });
        const content=response.choices[0].message.content;
        await sql` INSERT INTO creations (user_id ,prompt , content ,type) VALUES(${userId},'Review the uploaded resume',${content},'review-resume')`;

        res.json({success:true,content});

    } catch (error) {
        res.json({success:false,message:error.message});
    }
}

