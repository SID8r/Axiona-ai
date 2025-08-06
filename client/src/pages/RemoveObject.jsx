import { Scissors, Sparkle } from 'lucide-react';
import React, { useState } from 'react'
import { toast } from 'react-hot-toast';
import axios from "axios";
import { useAuth } from '@clerk/clerk-react';

axios.defaults.baseURL=import.meta.env.VITE_BASE_URL;

const RemoveObject = () => {
  const[input,setInput]=useState('');
  const[object,setObject]=useState('')
  const[loading,setLoading]=useState(false);
  const[content,setContent]=useState('');

  const {getToken}=useAuth();

  const onSubmitHandler=async(e)=>{
    e.preventDefault();
    try {
      setLoading(true);

      if(object.split(' ').length>1){
        return toast('Please enter only one object name.');
      }
      const formData=new FormData();
      formData.append('image',input);
      formData.append('object',object);

      const {data}=await axios.post('/api/ai/remove-image-object',formData,{
        headers:{Authorization:`Bearer ${await getToken()}`}
      })
      if(data.success){
        setContent(data.imageUrl);
      }else{
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
    setLoading(false);
  }
  return (
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700'>
    {/* Col -1 */}
    <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200'>
      <div className='flex items-center gap-3'>
        <Sparkle className='w-6 text-[#00F260]'/>
        <h1 className='text-xl font-semibold'>Object Removal</h1>
      </div>
      <p className='mt-6 text-sm font-semibold'>Upload Image</p>
      <input onChange={(e)=>setInput(e.target.files[0])} type="file" accept='image/*' className='w-full text-gray-600 p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300' required/>
      <p className='mt-6 text-sm font-semibold'>Describe object name to remove.</p>
      <textarea onChange={(e)=>setObject(e.target.value)} value={object} rows={4} type="text" placeholder='e.g. watch or spoon only single object name required' className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300' required/>
      <button disabled={loading} className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#0575E6] to-[#00F260] text-white px-4 py-2 text-sm rounded-lg mt-6 cursor-pointer'>
      {loading ? <span className='w-4 h-4 rounded-full my-1 border-2 border-t-transparent animate-spin'></span> 
          :<Scissors className='w-5'/> }
         Remove Object
      </button>
    </form>
    {/* Col -2 */}
    <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border-gray-200 min-h-96'>
      <div className='flex items-center gap-3'>
        <Scissors className='w-5 h-5 text-[#00F260]'/>
        <h1 className='text-xl font-semibold'>Processed Image</h1>
      </div>
      {!content ? (
        <div className='flex-1 flex justify-center items-center'>
        <div className='text-sm flex flex-col items-center gap-5 text-gray-400'>
          <Scissors className='w-9 h-9'/>
          <p>Upload an image and click "Remove Object" to get started</p>
        </div>
      </div>
      ) : (
        <div className='h-full mt-3'>
          <img src={content} alt="image" className='w-full h-full'/>
        </div>
      )}
    </div>
  </div>
  )
}

export default RemoveObject
