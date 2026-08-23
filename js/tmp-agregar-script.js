const fs = require('fs');

const paginas = ['index.html', 'productos.html', 'novedades.html', 'colecciones.html', 'login.html', 'register.html'];
const etiquetaMain = '<script src="js/main.js"></script>';
const etiquetaAuth = '<script src="js/autenticacion.js"></script>';

paginas.forEach((pagina) => {
    let texto = fs.readFileSync(pagina, 'utf8');

    if (texto.includes('js/autenticacion.js')) {
        console.log('ya estaba:', pagina);
        return;
    }

    if (!texto.includes(etiquetaMain)) {
        console.log('SIN main.js:', pagina);
        return;
    }

    const salto = texto.includes('\r\n') ? '\r\n' : '\n';
    texto = texto.replace(etiquetaMain, `${etiquetaAuth}${salto}    ${etiquetaMain}`);
    fs.writeFileSync(pagina, texto);
    console.log('actualizado:', pagina);
});
