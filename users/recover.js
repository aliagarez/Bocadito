import { $, api } from '/src/api.js';
$('#recover-form').onsubmit=async e=>{e.preventDefault();try{const result=await api('/users/recover','POST',{correo:$('#email').value,codigo:$('#code').value,password_nueva:$('#new-password').value});$('#status').textContent=result.message;e.target.reset();}catch(err){$('#status').textContent=err.message;}};
