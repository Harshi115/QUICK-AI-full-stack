import React, { useCallback, useEffect, useState } from 'react'
import { Gem, Sparkles } from 'lucide-react'
import { Protect, useAuth } from '@clerk/clerk-react'
import CreationItem from '../components/CreationItem'
import api,{formatApiError} from '../lib/api'

const Dashboard = () => {
 
  const [creations, setCreations] = useState([])
  const [loading, setLoading] = useState(true)
  const { getToken,isLoaded,isSignedIn } = useAuth()
  const [error,setError]=useState('')

  const getDashboardData = useCallback(async ()=>{
    setLoading(true);setError('');
    try {
      const { data } = await api.get('/api/user/get-user-creations', {
        headers : {Authorization: `Bearer ${await getToken()}`}
      })

      if (data.success) {
        setCreations(Array.isArray(data.creations)?data.creations:[])
      }else{
        setError(data.message)
      }
    } catch (error) {
      setError(formatApiError(error))
    }
    setLoading(false)
  },[getToken])

  useEffect(()=>{
    if(isLoaded&&isSignedIn)getDashboardData()
  }, [isLoaded,isSignedIn,getDashboardData])

  return (
    <div className='h-full overflow-y-scroll p-6'>
      <div className='flex justify-start gap-4 flex-wrap'>
        {/* Total Creations Card  */}
        <div className='flex justify-between items-center w-72 p-4 px-6 bg-white rounded-xl border border-gray-200'>
            <div className='text-slate-600'>
              <p className='text-sm'>Total Creations</p>
              <h2 className='text-xl font-semibold'>{error ? "—" : creations.length}</h2>
            </div>
            <div className='w-10 h-10 rounded-lg bg-gradient-to-br from-[#3588F2] to-[#0BB0D7] text-white flex justify-center items-center'>
              <Sparkles className='w-5 text-white' />
            </div>
        </div>

        {/* Active Plan Card  */}
        <div className='flex justify-between items-center w-72 p-4 px-6 bg-white rounded-xl border border-gray-200'>
            <div className='text-slate-600'>
              <p className='text-sm'>Active Plan</p>
              <h2 className='text-xl font-semibold'>
                <Protect plan='premium' fallback="Free">Premium</Protect>
              </h2>
            </div>
            <div className='w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF61C5] to-[#9E53EE] text-white flex justify-center items-center'>
              <Gem className='w-5 text-white' />
            </div>
        </div>

      </div>

    {
      loading ? 
      (
        <div className='flex justify-center items-center h-3/4'>
          <div className='animate-spin rounded-full h-11 w-11 border-3 border-purple-500 border-t-transparent'></div>
        </div>
      )
      :
      (
        error ? <div role='alert' className='mt-6 p-4 border rounded-xl bg-white'><p>{error}</p><button className='text-blue-600 mt-3 underline' onClick={getDashboardData}>Retry</button></div> : <div className='space-y-3'>
          <p className='mt-6 mb-4'>Recent Creations</p>
          {
            creations.length===0 ? <p className="bg-white rounded-xl border p-5 text-slate-500">No creations yet. Try an AI tool to create your first result.</p> : creations.map((item)=> <CreationItem key={item.id} item={item}/>)
          }
        </div>
      )
    }
    

    </div>
  )
}

export default Dashboard
