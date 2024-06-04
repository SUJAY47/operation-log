import { ids } from 'webpack'
import {db } from '../../firebase'
import { collection,doc,getDocs } from 'firebase/firestore'

export default async function home() {
  const collectionRef = collection(db,'222')
  const postCollectionSnapshot = await getDocs(collectionRef)
  const postList = postCollectionSnapshot.docs.map(doc => ({
    ...doc.data(), id:doc.id
  }))
  console.log("collection",postList)
  return(
    <></>
  )
  
}