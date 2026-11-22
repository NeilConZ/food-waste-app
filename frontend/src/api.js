// every request to a protected route uses this
// it adds the saved login token so the backend knows who is asking
export function authorizationHeaders() {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,    
    };
}