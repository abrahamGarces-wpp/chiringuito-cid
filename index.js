// Punto de entrada: creara la app de Express, registrara middlewares y rutas
// y arrancara el servidor.

const express = require('express');
const path = require('path');
const pool = require('./config/database');
//const {listarConciertos, obtenerConciertoPorId, crearConcierto, modificarConcierto, eliminarConcierto} = require('./datos/conciertos');
const rutasConciertos = require('./routes/conciertos');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/conciertos', rutasConciertos);
app.use('/api/conciertos/:id', rutasConciertos);


/*pool.query('SELECT 1')
.then(() => console.log('Conectado a MySQL'))
.catch(err => console.error('Error:', err.message));*/

















//listarConciertos().then(resultado => console.log(resultado));
//obtenerConciertoPorId(1).then(resultado => console.log(resultado));
//crearConcierto({artista:'Los Delinqüentes', fecha:'2027-08-22', hora:'22:00', descripcion:'Rumba canalla en directo',
  //estilo:'Rumba', precio:12, imagen_url:'https://picsum.photos/seed/delinquentes/800/500', instagram:null,
  //facebook:null, youtube:null, destacado:0}).then(resultado => console.log(resultado));


//obtenerConciertoPorId(14).then(resultado => console.log(resultado));
/*modificarConcierto(14, {artista:'Los Delinqüentes', fecha:'2027-08-22', hora:'22:30', descripcion:'Rumba canalla en directo',
    estilo:'Rumba', precio:15, imagen_url:'https://picsum.photos/seed/delinquentes/800/500', instagram:null,
    facebook:null, youtube:null, destacado:1}).then(resultado=> {
      if(resultado) {
        console.log('Se ha modificado el concierto')
        obtenerConciertoPorId(14).then(resultado => console.log(resultado))
      }
    });*/
  //eliminarConcierto(14).then(resultado=> {if(resultado) console.log('Se ha eliminado el concierto correctamente')});


  app.listen(3000, ()=>console.log("Escuchando en puerto 3000"));
