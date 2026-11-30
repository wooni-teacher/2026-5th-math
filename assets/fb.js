// 반월초 5학년 수학 허브 — Firebase(banwel-51, 국어 허브와 같은 프로젝트)
const firebaseConfig = {
  apiKey: "AIzaSyB7jCVyieaTKyvarkAvaDLNinxUWppTCdI",
  authDomain: "banwel-51.firebaseapp.com",
  databaseURL: "https://banwel-51-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "banwel-51",
  storageBucket: "banwel-51.firebasestorage.app",
  messagingSenderId: "489949688381",
  appId: "1:489949688381:web:680ce2806ba0f2e810b054",
  measurementId: "G-4ZZ6PVVKR2"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
// 수학 앱 데이터는 모두 math5/ 아래에 저장됩니다.
const MATH = db.ref('math5');
