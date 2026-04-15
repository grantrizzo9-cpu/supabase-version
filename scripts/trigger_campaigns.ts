
import axios from 'axios';
axios.get('http://localhost:3000/api/admin/trigger-campaigns').then(res => console.log(res.data)).catch(err => console.error(err));
