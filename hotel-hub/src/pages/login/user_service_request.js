import { db, collection, addDoc, Timestamp } from "../../index.js";

/**
 * Submit a service request to Firestore.
 * 
 * @param {Object} requestData - The service request data.
 * @param {string} requestData.description - The description of the request.
 * @param {boolean} requestData.housekeeping - Whether housekeeping is needed.
 * @param {boolean} requestData.maintenance - Whether maintenance is needed.
 * @param {boolean} requestData.roomservice - Whether roomservice is requested.
 * @param {string} requestData.reservations - Reservation or room info.
 */

export async function submitServiceRequest(requestData) {
  try {
    const docRef = await addDoc(collection(db, "service request"), {
      date: Timestamp.now(),
      description: requestData.description || "",
      housekeeping: requestData.housekeeping || false,
      maintenance: requestData.maintenance || false,
      roomService: requestData.roomService || false,
      reservations: requestData.reservations || ""
    });

    console.log("Service request submitted with ID:", docRef.id);
    return docRef.id;
  } catch (error) {
    console.error("Error submitting service request:", error);
    throw error;
  }
}
