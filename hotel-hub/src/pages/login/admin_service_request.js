import { db, collection, getDocs, updateDoc, deleteDoc, doc } from "../../index.js";

export async function getAllServiceRequests() {
  const serviceRequests = [];
  const querySnapshot = await getDocs(collection(db, "service request"));
  querySnapshot.forEach((docSnap) => {
    serviceRequests.push({ id: docSnap.id, ...docSnap.data() });
  });
  return serviceRequests;
}

export async function updateServiceRequest(id, updatedData) {
  const requestRef = doc(db, "service request", id);
  await updateDoc(requestRef, updatedData);
}

export async function deleteServiceRequest(id) {
  const requestRef = doc(db, "service request", id);
  await deleteDoc(requestRef);
}
