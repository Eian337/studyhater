// Firebase 설정 — Planerr와 같은 프로젝트(planerr-69a5a)를 씁니다.
// apiKey는 비밀번호가 아니라 프로젝트를 가리키는 공개 식별자이고, 데이터는 Firestore 보안 규칙
// (users/{본인 uid}/... 는 본인만 읽고 쓰기)이 보호합니다.
// null로 바꾸면 로그인 없이 이 기기에만 저장하는 '로컬 모드'로 동작합니다.
export const firebaseConfig = {
  apiKey: "AIzaSyCkEm6k67U-7ccZmpB_B4TpQvlL7F8VFbk",
  authDomain: "planerr-69a5a.firebaseapp.com",
  projectId: "planerr-69a5a",
  storageBucket: "planerr-69a5a.firebasestorage.app",
  messagingSenderId: "301322035684",
  appId: "1:301322035684:web:142099462485939ca467f1"
};

// Planerr와 분리하기 위한 Firebase 앱 이름. 로그인 상태와 캐시가 Planerr와 따로 저장됩니다.
export const APP_NAME = 'studyhater';
