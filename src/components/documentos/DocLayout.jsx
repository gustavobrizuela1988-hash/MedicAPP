import BrandMark from "@/components/BrandMark";
import { QrLocal } from "@/components/ui/qr-local";
import { CENTRO, DOC_TIPOS, fmtFecha } from "@/lib/clinica";

const linea = (color) => ({ borderTop: `1px solid ${color}`, opacity: 0.25 });

export default function DocLayout({ consulta, config, tipo, children }) {
  const centro = {
    nombre: config?.nombre_comercial || config?.nombre_centro || CENTRO.nombre,
    rif: config?.rif || CENTRO.rif,
    telefono: config?.telefono || CENTRO.telefono,
    correo: config?.correo || "",
    instagram: config?.instagram || CENTRO.instagram,
    direccion: config?.direccion || CENTRO.direccion,
  };
  const acento = config?.color_primario || "#12736b";
  const mostrarQr = config?.mostrar_qr !== false;
  const mostrarAlergias = config?.mostrar_alergias !== false;
  const origin = typeof window !== "undefined" ? window.location.origin : "https://medicapp-353v.vercel.app";
  const qrData = consulta?.id
    ? `${origin}/verificar/${consulta.id}/${tipo || "recipe"}`
    : `${consulta.id_consulta} | CI ${consulta.paciente_cedula}`;

  return (
    <div
      className="doc-sheet relative mx-auto bg-white text-[#12303a]"
      style={{ width: "8.5in", minHeight: "11in", padding: "0.5in 0.55in", boxShadow: "0 24px 60px -30px rgba(15,42,45,.45)" }}
    >
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
        {config?.logo_url ? (
          <img
            src={config.logo_url}
            alt="Marca de agua"
            className="h-[3.8in] w-[3.8in] object-contain opacity-[0.07]"
          />
        ) : (
          <BrandMark className="h-[3.4in] w-[3.4in] opacity-[0.05]" />
        )}
      </div>

      <header className="relative">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {config?.logo_url ? (
              <img src={config.logo_url} alt="Logo institucional" style={{ height: 54, width: 54, objectFit: "contain" }} />
            ) : (
              <BrandMark className="h-[54px] w-[54px]" />
            )}
            <div>
              <p style={{ fontSize: 15, fontWeight: 700, letterSpacing: 0.2, lineHeight: 1.15, color: acento }}>{centro.nombre}</p>
              <p style={{ fontSize: 10.5, color: "#4a6b72" }}>RIF {centro.rif}</p>
              <p style={{ fontSize: 10, color: "#4a6b72" }}>{DOC_TIPOS[tipo]?.label}</p>
              {config?.encabezado_documento && (
                <p style={{ fontSize: 9, color: "#4a6b72", marginTop: 2 }}>{config.encabezado_documento}</p>
              )}
            </div>
          </div>
          {mostrarQr && (
            <div className="text-right">
              <QrLocal value={qrData} size={92} style={{ marginLeft: "auto" }} />
              <p style={{ fontSize: 7.5, color: "#4a6b72", marginTop: 2 }}>
                {consulta.id_consulta} · CI {consulta.paciente_cedula}
              </p>
            </div>
          )}
        </div>

        <div style={{ ...linea(acento), marginTop: 10, marginBottom: 8 }} />

        <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr", gap: 6, fontSize: 10.5 }}>
          <p><span style={{ color: "#4a6b72" }}>Paciente: </span><strong>{consulta.paciente_nombre}</strong></p>
          <p><span style={{ color: "#4a6b72" }}>Edad: </span><strong>{consulta.paciente_edad || "—"}</strong></p>
          <p><span style={{ color: "#4a6b72" }}>C.I.: </span><strong>{consulta.paciente_cedula}</strong></p>
          <p><span style={{ color: "#4a6b72" }}>Especialidad: </span><strong>{consulta.especialidad}</strong></p>
          <p><span style={{ color: "#4a6b72" }}>Fecha: </span><strong>{fmtFecha(consulta.fecha_consulta)}</strong></p>
          <p><span style={{ color: "#4a6b72" }}>Consulta: </span><strong>{consulta.id_consulta}</strong></p>
        </div>

        {mostrarAlergias && consulta.paciente_alergias && (
          <div
            style={{
              marginTop: 8,
              border: "1px solid #c0392b",
              background: "#fdecea",
              color: "#a5281b",
              borderRadius: 6,
              padding: "5px 8px",
              fontSize: 9.5,
              fontWeight: 700,
              letterSpacing: 0.3,
            }}
          >
            ⚠ ALERGIA CRÍTICA: {consulta.paciente_alergias}
          </div>
        )}
      </header>

      <main className="relative" style={{ marginTop: 14, minHeight: "7.1in" }}>{children}</main>

      <footer className="relative" style={{ marginTop: 12 }}>
        <div style={{ ...linea(acento), marginBottom: 8 }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div style={{ fontSize: 10 }}>
            <p style={{ fontWeight: 700 }}>{consulta.medico_nombre || "Médico tratante"}</p>
            <p style={{ color: "#4a6b72" }}>
              {consulta.medico_especialidad || consulta.especialidad}
              {consulta.medico_colegiatura || config?.mpps ? ` · MPPS ${consulta.medico_colegiatura || config?.mpps}` : ""}
              {config?.colegio_num ? ` · ${config?.colegio_estado || "CM"} ${config.colegio_num}` : ""}
            </p>
            {(config?.firma_digital_url || config?.sello_url) && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
                {config?.firma_digital_url && (
                  <img src={config.firma_digital_url} alt="Firma digital" style={{ height: 36, objectFit: "contain" }} />
                )}
                {config?.sello_url && (
                  <img src={config.sello_url} alt="Sello húmedo" style={{ height: 40, objectFit: "contain" }} />
                )}
              </div>
            )}
            <p style={{ marginTop: 6, borderTop: `1px solid ${acento}`, width: 190, paddingTop: 3, fontSize: 8.5, color: "#4a6b72" }}>
              {config?.firma_sello || "FIRMA Y SELLO"}
            </p>
          </div>
          <div style={{ fontSize: 8.5, color: "#4a6b72", textAlign: "right", maxWidth: "3.1in" }}>
            {config?.responsable_nombre && <p style={{ fontWeight: 700 }}>Emitido por: {config.responsable_nombre}</p>}
            <p>{centro.telefono}{centro.correo ? ` · ${centro.correo}` : ""}</p>
            <p>Instagram {centro.instagram}</p>
            <p style={{ marginTop: 2 }}>{centro.direccion}</p>
            {config?.nota_pie && <p style={{ marginTop: 2 }}>{config.nota_pie}</p>}
          </div>
        </div>
      </footer>
    </div>
  );
}
