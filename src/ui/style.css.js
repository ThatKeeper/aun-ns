// En desarrollo carga la hoja como fichero; en el paquete final la hoja va incrustada en el HTML y este módulo no hace nada.
if (!globalThis.__ESTRATO_PACK__) await new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./style.css', import.meta.url); l.onload = l.onerror = r; document.head.appendChild(l); });
