# Browser mein yeh steps karo - Login Fix

## Step 1 - Browser Console kholo
http://localhost:3000 pe jao
F12 dabao → Console tab kholo

## Step 2 - Yeh paste karo Console mein aur Enter dabaao:
```javascript
localStorage.clear();
sessionStorage.clear();
location.reload();
```

## Step 3 - Login karo
- Email:    admin@leadgen.com  
- Password: Admin@123456

## Agar phir bhi na ho - Direct API test:
Browser address bar mein yeh URL daalo:
http://localhost:8000/api/v1/docs

Wahan "auth/login" endpoint try karo.
