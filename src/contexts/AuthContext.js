import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { warmUp, accessToken, clearTokens, get, loadTokens, post, saveTokens, setLogoutHandler } from '../services/api';
import { SOCKET_URL } from '../config';
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [socket, setSocket] = useState(null);
  const connect = () =>
    setSocket((old) => {
      old?.disconnect();
      return io(SOCKET_URL, { auth: { token: accessToken() }, transports: ['websocket'] });
    });
  const reset = useCallback(async () => {
    await clearTokens();
    setSocket((s) => {
      s?.disconnect();
      return null;
    });
    setUser(null);
  }, []);
  useEffect(() => {
    setLogoutHandler(reset);
    warmUp();
    (async () => {
      try {
        if (await loadTokens()) {
          const u = await get('/auth/me');
          if (u.role !== 'EMPLOYEE' && u.role !== 'COORDINATOR') throw { response: {} };
          setUser(u);
          connect();
        }
      } catch (e) {
        if (e?.response) await reset();
      } finally {
        setBooting(false);
      }
    })();
  }, [reset]);
  const login = async (email, password, role, department) => {
    const r = await post('/auth/login', { email, password, role, department });
    if (r.user.role !== 'EMPLOYEE' && r.user.role !== 'COORDINATOR') {
      try {
        await post('/auth/logout');
      } catch {
        /* ignore */
      }
      throw { response: { data: { message: 'This app is for telecallers and Operations Coordinators. Admins should use the web dashboard.' } } };
    }
    await saveTokens(r.accessToken, r.refreshToken);
    setUser(r.user);
    connect();
  };
  const logout = async () => {
    try {
      await post('/auth/logout');
    } catch {
      /* offline logout still clears the device */
    }
    await reset();
  };
  return <AuthCtx.Provider value={{ user, booting, socket, login, logout, setUser }}>{children}</AuthCtx.Provider>;
}

//------ 14.11.2026 -----------------
// import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
// import { io } from 'socket.io-client';
// import { warmUp, accessToken, clearTokens, get, loadTokens, post, saveTokens, setLogoutHandler } from '../services/api';
// import { SOCKET_URL } from '../config';
// const AuthCtx = createContext(null);
// export const useAuth = () => useContext(AuthCtx);
// export function AuthProvider({ children }) {
//   const [user, setUser] = useState(null);
//   const [booting, setBooting] = useState(true);
//   const [socket, setSocket] = useState(null);
//   const connect = () =>
//     setSocket((old) => {
//       old?.disconnect();
//       return io(SOCKET_URL, { auth: { token: accessToken() }, transports: ['websocket'] });
//     });
//   const reset = useCallback(async () => {
//     await clearTokens();
//     setSocket((s) => {
//       s?.disconnect();
//       return null;
//     });
//     setUser(null);
//   }, []);
//   useEffect(() => {
//     setLogoutHandler(reset);
//     warmUp();
//     (async () => {
//       try {
//         if (await loadTokens()) {
//           const u = await get('/auth/me');
//           if (u.role !== 'EMPLOYEE') throw { response: {} };
//           setUser(u);
//           connect();
//         }
//       } catch (e) {
//         if (e?.response) await reset();
//       } finally {
//         setBooting(false);
//       }
//     })();
//   }, [reset]);
//   const login = async (email, password) => {
//     const r = await post('/auth/login', { email, password });
//     if (r.user.role !== 'EMPLOYEE') {
//       try {
//         await post('/auth/logout');
//       } catch {
//         /* ignore */
//       }
//       throw { response: { data: { message: 'This app is for telecallers. Admins should use the web dashboard.' } } };
//     }
//     await saveTokens(r.accessToken, r.refreshToken);
//     setUser(r.user);
//     connect();
//   };
//   const logout = async () => {
//     try {
//       await post('/auth/logout');
//     } catch {
//       /* offline logout still clears the device */
//     }
//     await reset();
//   };
//   return <AuthCtx.Provider value={{ user, booting, socket, login, logout, setUser }}>{children}</AuthCtx.Provider>;
// }
