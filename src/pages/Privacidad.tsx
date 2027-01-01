import PageContainer from '@/components/layout/PageContainer';

const STORED = [
  'Tu puesto, idioma, voz y demás ajustes.',
  'Frases estudiadas, actividad diaria, logros, exámenes y diplomas de práctica, con el nombre que escribas.',
  'Las muestras de voz que grabes en Progreso.',
  'En el modo encargado, los códigos y datos de equipo que importes.',
];

const SENT = [
  {
    title: 'Reconocimiento de voz',
    when: 'Cuando pulsas el micrófono en Dictado o Roleplay, o «Decir la frase» al practicar.',
    what: 'Lo gestiona tu navegador, que puede enviar el audio a su fabricante (por ejemplo, Google en Chrome o Apple en Safari). La app solo recibe el texto. Si no quieres usarlo, escribe la respuesta.',
  },
  {
    title: 'Audio en euskera',
    when: 'Cuando escuchas una frase en euskera con conexión y no has descargado la voz vasca.',
    what: 'El texto de la frase se envía a Google Translate, que devuelve el audio. Google recibe también tu dirección IP.',
  },
  {
    title: 'Descarga de la voz vasca',
    when: 'Solo si pulsas «Descargar voz vasca» en los ajustes de voz.',
    what: 'El fichero llega de Hugging Face, que recibe tu dirección IP. Después, las frases en euskera se convierten en audio dentro de tu dispositivo y no se envían a nadie.',
  },
  {
    title: 'Voces del sistema',
    when: 'Cuando escuchas una frase con una voz marcada como «Network» en Ajustes.',
    what: 'El navegador puede enviar el texto de la frase al proveedor de esa voz. Las marcadas como «Local» no salen de tu dispositivo.',
  },
  {
    title: 'Cliente con IA en Roleplay',
    when: 'Solo si eliges «IA» antes de empezar la conversación. Por defecto responde un guion que no envía nada.',
    what: 'El texto de la conversación pasa por el servidor de la app (en Cloudflare), que no la guarda, y llega a Nous Research, que puede usar otros proveedores para generar la respuesta. Cloudflare recibe además tu dirección IP. HostelEnglish no controla cuánto tiempo conservan el texto esos proveedores: no incluyas datos personales. Los casos de alergias usan siempre el guion.',
  },
  {
    title: 'Alojamiento y tipografía',
    when: 'Al abrir la app.',
    what: 'La web se sirve desde GitHub Pages y la letra desde Google Fonts. Ambos reciben tu dirección IP y los datos técnicos de la conexión.',
  },
] as const;

const card = 'bg-surface/5 border border-border/10 rounded-[2rem] p-6 sm:p-8';

export default function Privacidad() {
  return (
    <PageContainer title="Privacidad">
      <div className="max-w-3xl mx-auto space-y-6 text-secondary">
        <p>
          HostelEnglish no pide registro, no muestra publicidad y no usa analítica. Aun así, algunas funciones
          necesitan servicios de otras empresas. Aquí tienes cuáles y cuándo.
        </p>

        <section aria-labelledby="priv-stored" className={card}>
          <h2 id="priv-stored" className="text-xl font-black text-primary mb-3">Qué se guarda en tu dispositivo</h2>
          <ul className="list-disc pl-5 space-y-2">
            {STORED.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <p className="mt-4">
            Si te grabas para compararte con una frase, esa grabación no se guarda: se borra al cambiar de frase.
          </p>
          <p className="mt-4">
            La app no envía estos datos a ningún servidor propio. Solo salen si tú los compartes, por ejemplo con un
            código QR o un respaldo.
          </p>
        </section>

        <section aria-labelledby="priv-sent" className={card}>
          <h2 id="priv-sent" className="text-xl font-black text-primary mb-3">Qué sale de tu dispositivo</h2>
          <dl className="space-y-5">
            {SENT.map((item) => (
              <div key={item.title}>
                <dt className="font-black text-primary">{item.title}</dt>
                <dd className="text-sm mt-1"><span className="font-bold">{item.when}</span> {item.what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="priv-perms" className={card}>
          <h2 id="priv-perms" className="text-xl font-black text-primary mb-3">Permisos</h2>
          <p>
            El micrófono y la cámara se piden solo al pulsar el botón que los usa. Puedes retirarlos cuando quieras en
            los ajustes del navegador. La app no pide permiso para enviarte notificaciones.
          </p>
        </section>

        <section aria-labelledby="priv-delete" className={card}>
          <h2 id="priv-delete" className="text-xl font-black text-primary mb-3">Cómo borrar tus datos</h2>
          <p>
            Borra los datos de este sitio en los ajustes de tu navegador. Se eliminan el progreso, los exámenes y las
            grabaciones, y no se pueden recuperar salvo que tengas un respaldo.
          </p>
        </section>

        <section aria-labelledby="priv-contact" className={card}>
          <h2 id="priv-contact" className="text-xl font-black text-primary mb-3">Responsable y contacto</h2>
          <p>
            Michel Macías, autor del proyecto:{' '}
            <a className="underline text-accent-text" href="mailto:michelmacias.it@gmail.com">michelmacias.it@gmail.com</a>
          </p>
        </section>
      </div>
    </PageContainer>
  );
}
