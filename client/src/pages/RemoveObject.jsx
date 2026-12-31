import { Scissors, Sparkles } from 'lucide-react'
import React, { useState } from 'react'
import api, { formatApiError, showWarning, chooseFile } from '../lib/api'
import { ImageResult } from '../components/ResultActions'
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';


const RemoveObject = () => {

  const [input, setInput] = useState('')
  const [object, setObject] = useState('')

  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const {getToken} = useAuth()
      
    const onSubmitHandler = async (e)=>{
          e.preventDefault();
      if (loading) return;
      if (!object.trim()) return toast.error("Describe the object to remove.");
      if (!input) return toast.error("Choose a file first.");
          try {
            setLoading(true)
          setErrorMessage('')
          setContent('')

              const formData = new FormData()
              formData.append('image', input)
              formData.append('object', object.trim())

              const { data } = await api.post('/api/ai/remove-image-object',formData, {headers: {Authorization: `Bearer ${await getToken()}`}})

            if (data.success) {
              setContent(data.content)
          showWarning(data)
            }else{
              setErrorMessage(data.message || 'The image provider could not finish this request.')
            }
          } catch (error) {
            setErrorMessage(formatApiError(error))
          } finally {
            setLoading(false)
          }
        }

  return (
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700'>
      {/* left col */}
      <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200'>

          <div className='flex items-center gap-3'>
            <Sparkles className='w-6 text-[#4A7AFF]'/>
            <h1 className='text-xl font-semibold'>Object Removal</h1>
          </div>

          <p className="text-xs text-slate-500 mt-2">Premium tool</p>
          <p className='mt-6 text-sm font-medium'>Upload image</p>

          <input onChange={(e)=>chooseFile(e,setInput)} type="file" accept='.jpg,.jpeg,.png,.webp' className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300 text-gray-600' required/>
          <p className="text-xs text-gray-500 mt-1">JPG, PNG or WEBP · up to 4 MB</p>

          <p className='mt-6 text-sm font-medium'>Describe object name to remove</p>

          <textarea onChange={(e)=>setObject(e.target.value)} value={object} maxLength={100} rows={4} className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300' placeholder='e.g., red car, coffee mug' required/>
          
          <button disabled={loading} className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#417DF6] to-[#8E37EB] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer'>
            {
              loading ? <span className='w-4 h-4 my-1 rounded-full border-2 border-t-transparent animate-spin'></span>
              : <Scissors className='w-5'/>
            }
            
            Remove object
          </button>
          {loading&&<p role='status' className='mt-3 text-xs text-slate-500'>Processing your image. This can take a little while.</p>}
          {errorMessage&&<p role='alert' className='mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800'>{errorMessage}</p>}
      </form>
      {/* Right col */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96'>

            <div className='flex items-center gap-3'>
              <Scissors className='w-5 h-5 text-[#4A7AFF]' />
              <h1 className='text-xl font-semibold'>Processed Image</h1>
            </div>

            {
              !content ? 
              (
              <div className='flex-1 flex justify-center items-center'>
              <div className='text-sm flex flex-col items-center gap-5 text-gray-400'>
                <Scissors className='w-9 h-9' />
                <p>Upload an image and click "Remove Object" to get started</p>
              </div>
            </div>
            )
              :
              (
                <ImageResult key={content} content={content}/>
              )
            }
            
      </div>
    </div>
   
  )
}

export default RemoveObject
