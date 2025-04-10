const admin = require('firebase-admin')
admin.initializeApp()

export async function setAdminClaim(uid){
    try{
        await admin.auth().setCustomerUserClaims(uid, {admin: true})
        console.log(`Admin claim set for user with UID: ${uid}`)
    }catch(error){
        console.log('Error setting custom claim: ', error)
    }
}