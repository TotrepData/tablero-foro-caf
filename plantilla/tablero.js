// La dirección terminada en #interno muestra la carga de datos y las áreas responsables
const INTERNO = location.hash === "#interno";
document.body.classList.toggle("interno", INTERNO);
addEventListener("hashchange", () => location.reload());
// Funciones de apoyo
const $ = (s) => document.querySelector(s),
  e = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const TABS = [
  "indicadores",
  "mediciones",
  "convocatoria",
  "actividades",
  "medios",
  "digital",
  "encuesta_2026",
  "satisfaccion",
  "relacionamiento",
  "oportunidades",
  "impacto",
  "rueda_negocios",
];
let X = JSON.parse($("#datos").textContent),
  E,
  Y,
  dim = "pais",
  fr = "",
  fe = "",
  abierta = null,
  elegido = "I01";
const num = (v, d = 1) => {
  const [a, b] = String(Math.abs(+(+v).toFixed(d))).split(".");
  return (v < 0 ? "−" : "") + a.replace(/\B(?=(\d{3})+$)/g, ".") + (b ? "," + b : "");
};
const big = (v) =>
  v >= 1e9 ? num(v / 1e9) + " mil millones" : v >= 1e6 ? num(v / 1e6) + " millones" : num(v, 2);
const usd = (v) => "US$ " + big(v);
const has = (v) => v !== null && v !== undefined && v !== "";
const val = (m) => m && (has(m.valor_corregido) ? m.valor_corregido : m.valor);
const M = (id, y = Y) =>
  X.mediciones.find((m) => m.id_indicador === id && +m.edicion === y && m.es_principal === "sí");
const fm = (m) => {
  const v = val(m);
  if (!has(v)) return null;
  if (isNaN(v)) return e(v);
  return m.unidad === "porcentaje" ? num(v) + "%" : m.unidad === "USD" ? usd(v) : big(v);
};
const esR = (m) => m?.medida === "Registros" && !has(m.valor_corregido);
const isD = (m) => m && m.tipo_dato === "dummy";
const tag = (m) =>
  !m || !has(val(m))
    ? ""
    : isD(m)
      ? '<span class="t">dato de prueba</span>'
      : m.revisado === "sí"
        ? ""
        : m.estado === "revisar"
          ? '<span class="t rv">dato por confirmar</span>'
          : "";
const of = (t, f = () => 1) => X[t].filter((r) => +r.edicion === Y && f(r)),
  dc = (a) => (a.some((r) => r.tipo_dato === "dummy") ? "d" : "");
const sum = (a, k) => a.reduce((s, r) => s + (+r[k] || 0), 0);
const ind = (id) => X.indicadores.find((i) => i.id_indicador === id);
// Los datos sin cifra se reúnen en una lista al final de cada sección
const PEND = Symbol();
let pendientes = [];
const row = (h, p, b, f, m) => {
  if (Array.isArray(b) && b[0] === PEND) {
    pendientes.push([h, b[1]]);
    return "";
  }
  return `<div class="r"><div><h3>${h}</h3>${p ? `<p>${p}</p>` : ""}</div><div>${b}<details class="fm"><summary>Fuente y metodología</summary><dl class="nt"><dt>Fuente</dt><dd>${e(f)}</dd><dt>Metodología</dt><dd>${e(m)}</dd></dl></details></div></div>`;
};
const none = (id) => [PEND, area(ind(id)?.responsable)];
// Escribe una sección, agrega sus pendientes y avisa en el botón si está vacía
function seccion(n, h) {
  const p = pendientes;
  pendientes = [];
  $("#b" + n).innerHTML =
    h +
    (p.length
      ? `<div class="r pend"><div><h3>Datos pendientes para ${Y}</h3></div><ul>${p.map(([x, a]) => `<li>${x}${INTERNO ? ` <small>${e(a)}</small>` : ""}</li>`).join("")}</ul></div>`
      : "");
  const s = $(`#secs [aria-controls="s${n}"] span`);
  s.querySelector("em")?.remove();
  if (!h) s.insertAdjacentHTML("beforeend", `<em>Pendiente</em>`);
}
const bars = (a, o = {}) => {
  const mx = o.max || Math.max(...a.map((r) => r[1]), 1);
  return (
    `<div class="${o.d || ""}">` +
    a
      .map(
        (r) =>
          `<div class="b"><span>${e(r[0])}</span><div><i style="width:calc(${((r[1] / mx) * 100).toFixed(2)}% * var(--k))${r[3] ? ";--c:" + r[3] : ""}"></i><span>${r[2] ?? num(r[1])}</span></div></div>`,
      )
      .join("") +
    "</div>"
  );
};
const cif = (id, l) => {
  const m = M(id);
  return `<button class="lk" data-id="${id}"><b>${fm(m) ?? "Sin dato"}</b>${l} ${tag(m)}</button>`;
};

// Ediciones que no tienen ni tendrán información de la rueda de negocios
const SIN_RUEDA = [2025];
const TEXTOS = JSON.parse($("#textos").textContent);
// Fuentes y áreas responsables
const NM = TEXTOS.nombres_de_archivos;
const cl = (i) => i?.fuente_descrita || i?.fuente || "";
const mi = (s) => s[0].toLowerCase() + s.slice(1);
const src = (a, id) => {
  const f = [
      ...new Set(
        a
          .filter((x) => x && x.tipo_dato !== "dummy" && x.tipo_dato !== "sin_dato")
          .map((x) => NM[x.archivo_origen] || x.archivo_origen)
          .filter(has),
      ),
    ].map((s, i) => (i ? mi(s) : s)),
    p = a.some((x) => x && x.tipo_dato === "dummy"),
    c = cl(ind(id));
  return f.length
    ? lista(f) + "." + (p ? " Las cifras de prueba son inventadas." : "")
    : p
      ? c + ". Las cifras de esta maqueta son inventadas."
      : c + ". La medición está pendiente.";
};
const area = (x) =>
  ({
    "gerencias de negocio": "Las gerencias de negocio de CAF son responsables de entregarlo.",
    "equipo organizador": "El equipo organizador es responsable de entregarlo.",
    "DADMI y DCE": "DADMI y DCE son responsables de entregarlo.",
  })[x] ||
  (!x || x === "por definir"
    ? "Falta asignar el área responsable de entregarlo."
    : x + " es responsable de entregarlo.");
const LB = TEXTOS.etiquetas,
  lb = (x) => LB[x] || x;
const lista = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a.at(-1));
// Abre una sección y cierra las demás. Con null se cierran todas
const botones = [...document.querySelectorAll("#secs button")];
$("#tabs").innerHTML = botones
  .map((b) => `<button type="button" aria-controls="${b.getAttribute("aria-controls")}">${b.querySelector("b").textContent}</button>`)
  .join("");
function pintar() {
  for (const b of document.querySelectorAll("[aria-controls]"))
    b.setAttribute("aria-expanded", b.getAttribute("aria-controls") === abierta);
  for (const b of botones) {
    const s = b.getAttribute("aria-controls");
    $("#" + s).hidden = s !== abierta;
    $(`#tabs [aria-controls="${s}"]`).hidden = b.hidden;
  }
  barra();
}
function abrir(id) {
  abierta = id;
  pintar();
  if (id === "s5") evolucion();
  if (id) scrollTo({ top: $("#secs").getBoundingClientRect().top + scrollY });
}
$("#secs").onclick = $("#tabs").onclick = (v) => {
  const s = v.target.closest("button")?.getAttribute("aria-controls");
  if (s) abrir(s === abierta ? null : s);
};
// La barra compacta aparece cuando los botones quedan fuera de la vista
function barra() {
  $("#fija").hidden = $("#secs").getBoundingClientRect().bottom > 0;
}
addEventListener("scroll", barra, { passive: true });
addEventListener("resize", barra);
// Dibuja todo el tablero para la edición seleccionada
function draw() {
  E = [...new Set(X.mediciones.map((m) => +m.edicion))].sort();
  if (!E.includes(Y)) Y = E[E.length - 1];
  const Pv = E.filter((y) => y < Y).pop();
  $("#ed").innerHTML = $("#ed2").innerHTML = E.map((y) => `<button aria-pressed="${y === Y}" data-y="${y}">${y}</button>`).join("");
  const P = X.indicadores.map((i) => M(i.id_indicador)),
    nd = P.filter(isD).length,
    nv = P.filter((m) => has(val(m)) && !isD(m)).length,
    nr = P.filter((m) => has(val(m)) && !isD(m) && m.estado === "revisar" && m.revisado !== "sí").length,
    N = P.length;
  $("#h").textContent = "Resultados del Foro Económico Internacional América Latina y el Caribe " + Y;
  $("#sub").textContent =
    "Quiénes participaron en el Foro que CAF organiza en Ciudad de Panamá, qué opinaron y qué negocios surgieron.";
  const rTot = (m, y = Y) =>
      sum(
        X.rueda_negocios.filter(
          (r) => +r.edicion === y && r.dimension === "total" && r.medida === m && r.rol === "Todos",
        ),
        "cantidad",
      ),
    recal = (id, y) => X.mediciones.find((r) => r.id_indicador === id && +r.edicion === y && r.medida === "Recalculado");
  // Conclusiones de la edición. Las cifras de prueba se anuncian como ejemplo
  const L = [],
    m1 = M("I01"),
    p1 = Pv && M("I01", Pv),
    m9 = M("I09"),
    rI = rTot("Empresas inscritas"),
    rA = rTot("Empresas asistentes"),
    conf = sum(
      of("rueda_negocios", (r) => r.dimension === "estado" && r.item === "Confirmada" && r.rol === "Todos"),
      "cantidad",
    );
  if (has(val(m1)) && !isD(m1)) {
    const q = has(val(p1)) && esR(p1) === esR(m1) ? val(m1) / val(p1) : 0;
    L.push(
      `${esR(m1) ? "Se registraron" : "Asistieron"} <b>${fm(m1)} personas</b>${q ? (q >= 1.5 ? `, ${num(q)} veces las de ${Pv}` : `, frente a ${fm(p1)} en ${Pv}`) : has(val(M("I02"))) ? ` y participaron ${fm(M("I02"))} países` : ""}.${m1.estado === "revisar" && m1.revisado !== "sí" ? " El dato está por confirmar." : ""}`,
    );
  }
  if (has(val(m9)) && !isD(m9)) {
    const r = Pv && recal("I09", Pv);
    if (r) L.push(`El Foro apareció en <b>${fm(m9)} noticias</b>, frente a ${big(val(r))} en ${Pv} con el mismo criterio de búsqueda.`);
    else if (has(val(M("I12"))))
      L.push(`La página web del Foro recibió <b>${fm(M("I12"))} visitas</b> y sus videos sumaron ${fm(M("I14"))} reproducciones.`);
  }
  if (rA) L.push(`A la rueda de negocios asistieron <b>${num(rA)} empresas</b> de las ${num(rI)} inscritas.`);
  else if (rI)
    L.push(
      `La rueda de negocios ya tiene <b>${num(rI)} empresas inscritas</b>${conf ? ` y ${num(conf)} confirmaron su participación` : ""}.${isD(m1) ? " Este dato es real." : ""}`,
    );
  if (isD(M("I23")) && isD(M("I32")))
    L.push(
      `Ejemplo con datos de prueba: el <b>${fm(M("I23"))}</b> de los asistentes quedó satisfecho con los contenidos y se identificaron <b>${fm(M("I32"))} oportunidades</b> de negocio.`,
    );
  $("#clave").innerHTML = L.length ? `<h2>Lo más importante de ${Y}</h2><ul>${L.map((x) => `<li>${x}</li>`).join("")}</ul>` : "";
  $("#av").innerHTML =
    `<div class="aviso">${nd ? '<span class="sw"></span>' : ""}<span>${nd ? `<b>Maqueta con datos de prueba.</b> ${nd === N ? "Las cifras de los " + N + " indicadores de " + Y + " son inventadas" : nd + " indicadores de " + Y + " tienen cifras inventadas"} para mostrar el diseño. Las barras rayadas identifican estos datos.${of("rueda_negocios", (r) => r.tipo_dato !== "dummy" && has(r.cantidad)).length ? " Las inscripciones a la rueda de negocios son reales." : ""}` : `Hay cifras para ${nv} de los ${N} indicadores de ${Y} y ${nr} de ellas están por confirmar. ${["I23", "I28", "I32"].every((i) => !has(val(M(i)))) ? "Los datos de satisfacción, contactos y oportunidades están pendientes." : `Los otros ${N - nv} están pendientes.`}`}</span></div>`;
  // Cinco cifras principales. Las que están pendientes ceden su lugar a otras con dato
  const C5 = [
    ["I01", "Personas que asistieron al Foro"],
    ["I02", "Países representados"],
    ["I23", "Personas satisfechas con los contenidos"],
    ["I28", "Personas que hicieron un contacto útil"],
    ["I32", "Oportunidades de negocio identificadas"],
    ["I03", "Instituciones representadas"],
    ["I09", "Noticias que mencionaron al Foro"],
    ["I12", "Visitas a la página web"],
  ];
  $("#five").innerHTML = C5.filter(([id]) => fm(M(id)))
    .slice(0, 5)
    .map(([id, l]) => {
      const m = M(id),
        r = Pv && recal(id, Pv),
        p = r || (Pv && M(id, Pv));
      return `<button data-id="${id}"><span>${id === "I01" && esR(m) ? "Personas registradas en el Foro" : l}</span><b>${fm(m)}</b><span class="t">${!Pv ? "Primera edición con datos" : fm(p) ? `${fm(p)}${id === "I01" && esR(p) ? " personas registradas" : ""} en ${Pv}${r ? "<br>con el mismo criterio" : ""}` : `Sin dato en ${Pv}`}</span>${tag(m)}</button>`;
    })
    .join("");

  // Sección 1. Participación, actividades y difusión
  let h = "";
  const tot = of("convocatoria", (r) => r.dimension === "total")[0];
  if (tot) {
    const f = [
        ["Personas registradas", "registros"],
        ["Personas aprobadas", "aprobados"],
        ["Personas que asistieron", "asistentes"],
      ].filter((x) => has(tot[x[1]])),
      as = has(tot.asistentes);
    h += row(
      as
        ? `Personas registradas, aprobadas y asistentes en ${Y}`
        : has(tot.aprobados)
          ? `Personas registradas y aprobadas en ${Y}`
          : `Personas registradas en ${Y}`,
      as
        ? `Asistió el ${num((tot.asistentes / tot.aprobados) * 100)}% de las personas aprobadas.`
        : "El número de asistentes está pendiente.",
      bars(
        f.map((x) => [x[0], +tot[x[1]]]),
        { d: dc([tot]) },
      ),
      src([tot], "I05"),
      "Una persona registrada llenó el formulario. Una persona aprobada recibió autorización de CAF para entrar. Una persona asistente registró su ingreso en el control de acceso.",
    );
  } else
    h += row(
      `Personas registradas, aprobadas y asistentes en ${Y}`,
      "",
      none("I01"),
      src([], "I05"),
      ind("I01").formula,
    );
  const dd = of("convocatoria", (r) => r.dimension === dim),
    k = dd.some((r) => has(r.asistentes)) ? "asistentes" : "aprobados",
    DN = { pais: "país", sector: "sector de trabajo", categoria: "categoría de participación" }[dim],
    who = k === "asistentes" ? "asistentes" : "personas aprobadas";
  if (dd.length) {
    const a = dd.filter((r) => !["Sin dato", "No válido"].includes(r.valor)).sort((x, y) => y[k] - x[k]),
      sd = dd.find((r) => r.valor === "Sin dato"),
      T = sum(a, k),
      top = a.slice(0, 12),
      rs = a.slice(12);
    h += row(
      k === "asistentes" ? `Asistentes en ${Y} por ${DN}` : `Personas aprobadas en ${Y} por ${DN}`,
      `${e(a[0].valor)} es el grupo más numeroso, con el ${num((a[0][k] / T) * 100)}% del total con información.`,
      `<div class="seg" role="group" aria-label="Agrupar por">${[
        ["pais", "País"],
        ["sector", "Sector"],
        ["categoria", "Categoría"],
      ]
        .map(([a, b]) => `<button data-dim="${a}" aria-pressed="${a === dim}">${b}</button>`)
        .join("")}</div>` +
        bars(
          [
            ...top.map((r) => [r.valor, +r[k]]),
            ...(rs.length ? [[`Otros ${rs.length} países o territorios`, sum(rs, k), null, "var(--g)"]] : []),
          ],
          { d: dc(dd) },
        ),
      src(dd, "I02"),
      `Cada persona indicó su ${DN} en el formulario de registro. Los nombres escritos de varias formas se unificaron.${sd && sd[k] ? ` El porcentaje excluye a ${num(sd[k])} personas que dejaron el campo vacío.` : ""}`,
    );
  } else h += row(`Asistentes en ${Y} por ${DN}`, "", none("I02"), src([], "I02"), ind("I02").formula);
  const ac = of("actividades");
  if (ac.length) {
    const g = {};
    ac.forEach((r) => (g[r.tipo] = (g[r.tipo] || 0) + +r.cantidad));
    h += row(
      `Actividades y publicaciones del Foro en ${Y} por tipo`,
      ac.length > 5
        ? `Se realizaron ${num(
            sum(
              ac.filter((r) => r.tipo !== "Publicación o iniciativa"),
              "cantidad",
            ),
          )} actividades.`
        : "El detalle de las sesiones por tipo está pendiente.",
      bars(
        Object.entries(g).sort((a, b) => b[1] - a[1]),
        { d: dc(ac) },
      ),
      src(ac, "I07"),
      "Se cuentan las actividades de la agenda final y las publicaciones presentadas.",
    );
  } else
    h += row(`Actividades del Foro en ${Y} por tipo`, "", none("I07"), src([], "I07"), ind("I07").formula);
  seccion(1, h);

  // Difusión en medios, redes sociales y página web
  h = "";
  const ACL = {
    I10: "Suma de visitantes mensuales de los medios que publicaron",
    I17: "Combina la cantidad, la audiencia y el tono de las noticias",
  };
  const mt = ["I09", "I10", "I13", "I11", "I12", "I14", "I17"];
  h += row(
    "Visibilidad del Foro en medios, redes sociales y página web por año",
    "Las cifras marcadas como dato por confirmar usan criterios de búsqueda diferentes o tienen documentos pendientes.",
    `<div class="sc"><table><thead><tr><th>Indicador</th>${E.map((y) => `<th class="n">${y}</th>`).join("")}</tr></thead><tbody>${mt
      .map(
        (id) =>
          `<tr><td><button class="lk" data-id="${id}">${e(ind(id).nombre_corto)}</button>${ACL[id] ? `<br><small>${ACL[id]}</small>` : ""}</td>${E.map((y) => {
            const m = M(id, y),
              rc = X.mediciones.find(
                (r) => r.id_indicador === id && +r.edicion === y && r.medida === "Recalculado",
              );
            return `<td class="n">${y === Y ? "<b>" : ""}${fm(m) ?? '<span class="t">sin dato</span>'}${y === Y ? "</b>" : ""}<br>${tag(m)}${rc ? `<br><span class="t">${big(val(rc))} con el criterio de 2026</span>` : ""}</td>`;
          }).join("")}</tr>`,
      )
      .join("")}</tbody></table></div>`,
    src(
      mt.flatMap((i) => E.map((y) => M(i, y))),
      "I09",
    ),
    "Meltwater es una plataforma que rastrea noticias y redes sociales. La audiencia potencial suma los visitantes mensuales de cada medio y estima cuántas personas pudieron ver las noticias. Las cifras con el criterio de 2026 se calcularon con los porcentajes de crecimiento del informe de ese año.",
  );
  const tn = E.map((y) => [y, M("I18", y), M("I20", y), M("I19", y)]).filter((r) =>
    r.slice(1).every((m) => has(val(m))),
  );
  if (tn.length) {
    const c = ["var(--b)", "var(--g)", "var(--o)"];
    h += row(
      "Tono de las noticias sobre el Foro por año",
      "La mayoría de las noticias tiene un tono neutral. Los informes de 2025 y 2026 usaron búsquedas diferentes.",
      tn
        .map(
          ([y, ...m]) =>
            `<div class="b ${isD(m[0]) ? "d" : ""}"><span>${y}</span><div class="co"><div class="st">${m.map((q, i) => `<span style="flex:${val(q)};--c:${c[i]}" title="${val(q)}% ${["positivo", "neutral", "negativo"][i]}"></span>`).join("")}</div><small>${val(m[0])}% positivo, ${val(m[1])}% neutral y ${val(m[2])}% negativo</small></div></div>`,
        )
        .join("") +
        `<div class="lg">${["Positivo", "Neutral", "Negativo"].map((l, i) => `<span><i style="--c:${c[i]}"></i>${l}</span>`).join("")}</div>`,
      src(
        tn.flatMap((r) => r.slice(1)),
        "I18",
      ),
      "Meltwater clasifica cada noticia de forma automática según las palabras que contiene. Los porcentajes están redondeados y su suma puede variar un punto. El informe de 2025 y el de 2026 usaron búsquedas diferentes.",
    );
  }
  const cp = of("medios", (r) => r.bloque === "cobertura_por_pais");
  if (cp.length)
    h += row(
      `Países donde se publicaron más noticias sobre el Foro en ${Y}`,
      `Los medios de ${e(cp[0].item)} publicaron el mayor número de noticias.`,
      bars(
        cp.map((r) => [r.item, +r.valor]),
        { d: dc(cp) },
      ),
      src(cp, "I09"),
      `Se cuentan las noticias según el país del medio que las publicó. La gráfica muestra los ${cp.length} países con más noticias.`,
    );
  seccion(7, h);

  // Sección 2. Satisfacción, contactos y oportunidades
  h = "";
  const sf = of("satisfaccion", (r) => r.pregunta !== "Temas para próximas ediciones"),
    tS = `Satisfacción de los asistentes con el Foro en ${Y}`;
  if (sf.length) {
    const q = [...new Set(sf.map((r) => r.pregunta))],
      c = ["var(--o)", "var(--o2)", "var(--g)", "var(--b2)", "var(--b)"];
    h += row(
      tS,
      "El porcentaje de cada barra corresponde a las personas satisfechas o muy satisfechas.",
      q
        .map((p) => {
          const a = sf.filter((r) => r.pregunta === p).sort((x, y) => x.opcion - y.opcion),
            T = sum(a, "respuestas");
          return `<div class="b ${dc(a)}"><span>${e(lb(p))}</span><div><div class="st">${a.map((r) => `<span style="flex:${r.respuestas};--c:${c[r.opcion - 1]}" title="${num(r.respuestas)} respuestas con calificación ${e(r.opcion)}"></span>`).join("")}</div><b style="width:52px">${num(
            (sum(
              a.filter((r) => r.opcion >= 4),
              "respuestas",
            ) /
              T) *
              100,
          )}%</b></div></div>`;
        })
        .join("") +
        `<div class="lg">${c.map((x, i) => `<span><i style="--c:${x}"></i>${["Muy insatisfecho", "Insatisfecho", "Intermedio", "Satisfecho", "Muy satisfecho"][i]}</span>`).join("")}</div>`,
      src(sf, "I23"),
      "Cada persona califica de 1 a 5 al salir del Foro. Las calificaciones 4 y 5 cuentan como satisfacción.",
    );
  } else
    h += row(
      tS,
      "",
      none("I23"),
      src([], "I23"),
      ind("I23").formula,
    );
  const sa = ac
    .filter((r) => has(r.satisfaccion_promedio_1a5))
    .sort((a, b) => b.satisfaccion_promedio_1a5 - a.satisfaccion_promedio_1a5);
  if (sa.length) {
    const g = (t, a) =>
      `<h4>${t}</h4>` +
      bars(
        a.map((r) => [r.actividad, +r.satisfaccion_promedio_1a5]),
        { d: dc(sa), max: 5 },
      );
    h += row(
      `Actividades con las calificaciones más altas y más bajas en ${Y}`,
      "Las calificaciones van de 1 a 5 puntos.",
      `<div class="dos"><div>${g("Cinco calificaciones más altas", sa.slice(0, 5))}</div><div>${g("Cinco calificaciones más bajas", sa.slice(-5))}</div></div>`,
      src(sa, "I27"),
      "Al terminar cada actividad, los asistentes la califican con un código QR. La gráfica muestra el promedio de cada actividad.",
    );
  }
  const en = X.encuesta_2026.filter((r) => +r.edicion === Y);
  if (en.length) {
    const t = (p, a, l) =>
      `<div><h4>${l}</h4>` +
      bars(
        en
          .filter((r) => r.pregunta === p && r.ambito === a)
          .slice(0, 5)
          .map((r) => [lb(r.categoria), +r.menciones]),
        { max: +en[0].respuestas_totales },
      ) +
      "</div>";
    h += row(
      `Opiniones sobre lo que se debe conservar, mejorar e innovar en el Foro ${Y}`,
      `La alimentación fue el aspecto con más pedidos de mejora. La encuesta recibió ${en[0].respuestas_totales} respuestas.`.replace("La alimentación", () => {
        const x = en.filter((r) => r.pregunta === "mejorar").sort((a, b) => b.menciones - a.menciones)[0];
        return lb(x.categoria) + ", con " + x.menciones + " menciones,";
      }),
      '<div class="dos">' +
        t("preservar", "logística", "Aspectos de logística por conservar") +
        t("preservar", "programa", "Aspectos del programa por conservar") +
        t("mejorar", "logística", "Aspectos de logística por mejorar") +
        t("mejorar", "programa", "Aspectos del programa por mejorar") +
        t("innovar", "general", "Ideas nuevas para el próximo Foro") +
        "</div>",
      src(en, "I26"),
      `La encuesta tuvo preguntas abiertas y recibió ${en[0].respuestas_totales} respuestas. Cada barra indica cuántas respuestas mencionaron el tema. Los resultados describen la opinión de quienes respondieron.`,
    );
  }
  const ct = of("relacionamiento", (r) => r.bloque === "contactos_por_participante"),
    ag = of("relacionamiento", (r) => r.bloque === "acuerdo"),
    tC = `Contactos útiles que hizo cada asistente en ${Y}`;
  h += ct.length
    ? row(
        tC,
        `Cada persona hizo en promedio ${num(val(M("I29")), 2)} contactos útiles. El Foro registró ${ag.length} acuerdos o compromisos.`,
        bars(
          ct.map((r) => [
            +r.item === 0 ? "Ningún contacto" : r.item + (+r.item === 1 ? " contacto" : " contactos"),
            +r.valor,
            num(r.valor) + " personas",
          ]),
          { d: dc(ct) },
        ),
        src(ct, "I28"),
        "Cada persona indica en la encuesta de salida cuántos contactos útiles para su trabajo o institución hizo durante el Foro.",
      )
    : row(tC, "", none("I28"), src([], "I28"), ind("I28").formula);
  const op = of("oportunidades"),
    ET = ["Contacto", "Interés", "Necesidad", "Reunión", "Oportunidad formal", "Propuesta", "Aprobación"],
    EL = [
      "Contacto inicial",
      "Interés expresado",
      "Necesidad identificada",
      "Reunión acordada",
      "Oportunidad registrada",
      "Propuesta en preparación",
      "Iniciativa aprobada",
    ],
    tO = `Oportunidades de negocio para CAF identificadas en el Foro ${Y} por etapa de avance`;
  h += op.length
    ? row(
        tO,
        `Se identificaron ${op.length} oportunidades. ${op.filter((r) => has(r.monto_potencial_usd)).length} tienen un valor estimado, que suma ${usd(sum(op, "monto_potencial_usd"))}.`,
        bars(
          ET.map((t, i) => [EL[i], op.filter((r) => r.etapa === t).length]),
          { d: dc(op) },
        ),
        src(op, "I32"),
        "Las gerencias de negocio de CAF registran cada oportunidad con un código único. Las etapas van del contacto inicial a la iniciativa aprobada. Cada oportunidad se cuenta en su etapa actual.",
      )
    : row(tO, "", none("I32"), src([], "I32"), ind("I32").formula);
  seccion(2, h);

  // Rueda de negocios entre empresas
  const rn = of("rueda_negocios"),
    fR = "Base histórica de la rueda de negocios de CAF",
    pick = (d, m, rol = "Todos") =>
      rn.filter((r) => r.dimension === d && r.medida === m && r.rol === rol && has(r.cantidad)),
    tot2 = (d, m, rol) => sum(pick(d, m, rol), "cantidad"),
    grupo = (d, m) => {
      const g = {};
      pick(d, m).forEach((r) => (g[r.item] = (g[r.item] || 0) + +r.cantidad));
      return Object.entries(g).sort((a, b) => b[1] - a[1]);
    },
    vacio = [PEND, "DADMI y AmCham son responsables de entregarlo."];
  const ins = tot2("total", "Empresas inscritas"),
    asi = tot2("total", "Empresas asistentes");
  h = "";
  if (ins) {
    const f = [
      ["Empresas vendedoras inscritas", tot2("total", "Empresas inscritas", "Exportador")],
      ["Empresas compradoras inscritas", tot2("total", "Empresas inscritas", "Comprador")],
    ];
    if (asi)
      f.push(
        ["Empresas vendedoras asistentes", tot2("total", "Empresas asistentes", "Exportador")],
        ["Empresas compradoras asistentes", tot2("total", "Empresas asistentes", "Comprador")],
      );
    h += row(
      asi
        ? `Empresas inscritas y asistentes a la rueda de negocios de ${Y}`
        : `Empresas inscritas en la rueda de negocios de ${Y}`,
      asi
        ? `Asistieron ${num(asi)} de las ${num(ins)} empresas inscritas, el ${num((asi / ins) * 100)}%.`
        : `La lista tiene ${num(ins)} empresas. La asistencia se conocerá después de la rueda.${Y === 2027 ? " Es una lista preliminar con corte al 17 de diciembre de 2026." : ""}`,
      bars(f, { d: dc(pick("total", "Empresas inscritas")) }),
      src(pick("total", "Empresas inscritas"), "I01"),
      Y === 2026
        ? "Cada empresa se cuenta una vez, aunque haya enviado a varias personas. Una empresa asistió cuando al menos una de sus personas ingresó. Una empresa que vende y compra aparece en los dos grupos y se cuenta una vez en el total."
        : Y === 2027
          ? "La lista es preliminar y tiene corte al 17 de diciembre de 2026. Reúne la rueda de bienes y servicios y la de turismo. Falta la lista de empresas vendedoras de turismo. Una empresa que vende y compra aparece en los dos grupos y se cuenta una vez en el total."
          : "Cada empresa se cuenta una vez por rueda.",
    );
    const es = grupo("estado", "Empresas inscritas");
    if (es.length) {
      const ord = ["Pre preinscrita", "Inscrita", "Aceptada", "Confirmada"],
        pv = tot2("participacion_previa", "Empresas inscritas");
      h += row(
        `Avance de las inscripciones a la rueda de negocios de ${Y}`,
        `${num(es.find((x) => x[0] === "Confirmada")?.[1] || 0)} empresas tienen su participación confirmada.${pv ? ` ${num(pv)} empresas ya se habían inscrito en la edición anterior.` : ""}`,
        bars(
          ord.map((o) => [lb(o), es.find((x) => x[0] === o)?.[1] || 0]),
          { d: dc(pick("estado", "Empresas inscritas")) },
        ),
        src(pick("estado", "Empresas inscritas"), "I01"),
        "Cada empresa se cuenta en su etapa más avanzada. Las empresas de la edición anterior se identificaron por su nombre, por lo que la cifra es aproximada.",
      );
    }
    const pa = grupo("pais", "Empresas inscritas"),
      se = grupo("sector", "Empresas inscritas");
    h += row(
      `Empresas inscritas en la rueda de negocios de ${Y} por país`,
      `Participan empresas de ${pa.length} países y territorios. ${e(pa[0][0])} tiene el mayor número, con ${num(pa[0][1])}.`,
      bars(
        [
          ...pa.slice(0, 12),
          ...(pa.length > 12
            ? [[`Otros ${pa.length - 12}`, pa.slice(12).reduce((s, x) => s + x[1], 0), null, "var(--g)"]]
            : []),
        ],
        { d: dc(pick("pais", "Empresas inscritas")) },
      ),
      src(pick("pais", "Empresas inscritas"), "I01"),
      "Se usa el país que informó cada empresa. Los nombres escritos de varias formas se unificaron.",
    );
    const nd2 = se.find((x) => x[0] === "Otros / No determinado")?.[1] || 0,
      s2 = se.filter((x) => x[0] !== "Otros / No determinado");
    h += row(
      `Empresas inscritas en la rueda de negocios de ${Y} por sector`,
      `${e(s2[0][0])} es el sector con más empresas, con ${num(s2[0][1])}. La clasificación es aproximada.`,
      bars(
        [
          ...s2.slice(0, 10),
          ...(s2.length > 10
            ? [
                [
                  `Otros ${s2.length - 10} sectores`,
                  s2.slice(10).reduce((s, x) => s + x[1], 0),
                  null,
                  "var(--g)",
                ],
              ]
            : []),
          ...(nd2 ? [["Sector sin identificar", nd2, null, "var(--g)"]] : []),
        ],
        {
          d: dc(pick("sector", "Empresas inscritas")),
        },
      ),
      src(pick("sector", "Empresas inscritas"), "I01"),
      Y === 2026
        ? "El sector se dedujo del nombre de cada empresa, por lo que la clasificación es aproximada."
        : "El sector se asignó según el nombre de la empresa y la descripción de su actividad.",
    );
  } else
    h += row(
      `Empresas inscritas en la rueda de negocios de ${Y}`,
      "",
      vacio,
      `${fR}. La medición está pendiente.`,
      "Cada empresa se cuenta una vez por rueda.",
    );
  const rs2 = (m) => rn.find((r) => r.dimension === "resultado" && r.medida === m && has(r.cantidad)),
    RM = [
      ["Citas programadas", "citas programadas", num],
      ["Citas celebradas", "citas celebradas", num],
      ["Acuerdos cerrados", "acuerdos cerrados", num],
      ["Valor de los acuerdos en USD", "en acuerdos entre empresas", usd],
    ].filter(([m]) => rs2(m)),
    tR = `Citas y acuerdos entre empresas en la rueda de negocios de ${Y}`;
  h += RM.length
    ? row(
        tR,
        rs2("Citas celebradas") && rs2("Acuerdos cerrados")
          ? `El ${num((rs2("Acuerdos cerrados").cantidad / rs2("Citas celebradas").cantidad) * 100)}% de las citas celebradas terminó en un acuerdo.`
          : "",
        `<div class="nums">${RM.map(([m, l, f]) => `<div><b>${f(+rs2(m).cantidad)}</b>${l} ${rs2(m).tipo_dato === "dummy" ? '<span class="t">dato de prueba</span>' : ""}</div>`).join("")}</div>`,
        RM.some(([m]) => rs2(m).tipo_dato === "dummy")
          ? `${fR}. Las cifras de esta maqueta son inventadas.`
          : `${fR}.`,
        "Una cita es una reunión entre una empresa que vende y una que compra. Un acuerdo es un contrato, una orden de compra, una carta de intención o una negociación en curso reportada por las empresas.",
      )
    : row(
        tR,
        "",
        vacio,
        `${fR}. La medición está pendiente.`,
        "Una cita es una reunión entre una empresa que vende y una que compra. Un acuerdo es un compromiso comercial reportado por las empresas.",
      );
  const sr = SIN_RUEDA.includes(Y),
    bR = $('#secs [aria-controls="s6"]');
  if (sr) pendientes = [];
  seccion(6, sr ? " " : h);
  $("#s6").classList.toggle("na", sr);
  $("#sinrueda").textContent = sr ? `La edición ${Y} no tiene información de la rueda de negocios.` : "";
  bR.hidden = sr;
  if (sr && abierta === "s6") abierta = null;

  // Sección 3. Seguimiento a los tres y seis meses
  const mc = of("relacionamiento", (r) => r.bloque === "mantuvo_contacto");
  const tM = "Personas que mantienen los contactos que hicieron en el Foro " + Y,
    tP = `Oportunidades del Foro ${Y} que entraron a la cartera de proyectos en preparación`;
  seccion(
    3,
    (mc.length
      ? row(
          tM,
          `A los ${e(mc.at(-1).corte)}, el ${num((mc.at(-1).valor / mc.at(-1).base) * 100)}% de quienes respondieron mantiene algún contacto.`,
          bars(
            mc.map((r) => [
              "A los " + r.corte,
              (r.valor / r.base) * 100,
              `${num((r.valor / r.base) * 100)}% <span class="t">${num(r.valor)} de ${num(r.base)} respuestas</span>`,
            ]),
            { max: 100, d: dc(mc) },
          ),
          src(mc, "I31"),
          "CAF envía una encuesta de seguimiento a los tres y a los seis meses. El porcentaje se calcula sobre las personas que responden en cada momento.",
        )
      : row(tM, "", none("I31"), src([], "I31"), ind("I31").formula)) +
    (op.length
      ? row(
          tP,
          `A los seis meses, ${op.filter((r) => r.en_pipeline_6m === "sí").length} de ${op.length} oportunidades están en la cartera, que reúne las iniciativas que CAF estudia para una posible aprobación.`,
          bars(
            [
              ["Oportunidades identificadas", op.length],
              ["En cartera a los 3 meses", op.filter((r) => r.en_pipeline_3m === "sí").length],
              ["En cartera a los 6 meses", op.filter((r) => r.en_pipeline_6m === "sí").length],
            ],
            { d: dc(op) },
          ),
          src(op, "I34"),
          "La cartera de proyectos en preparación reúne las iniciativas que CAF estudia para una posible aprobación. Las gerencias de negocio informan el avance de cada oportunidad.",
        )
      : row(tP, "", none("I34"), src([], "I34"), ind("I34").formula)),
  );
  // Sección 4. Resultados a los doce meses
  const im = of("impacto"),
    tI = `Operaciones, cooperaciones técnicas y alianzas a las que contribuyó el Foro ${Y}`,
    ii = ["I37", "I38", "I35", "I36", "I39"];
  const r4 = row(
    tI,
    ii.some((i) => has(val(M(i)))) ? "Cifras de los doce meses posteriores al Foro. Una operación de crédito es un préstamo de CAF y una cooperación técnica es un apoyo para estudios o asistencia." : "",
    ii.some((i) => has(val(M(i))))
      ? `<div class="nums">${cif("I37", "operaciones de crédito aprobadas")}${cif("I38", "en operaciones de crédito")}${cif("I35", "cooperaciones técnicas")}${cif("I36", "en cooperaciones técnicas")}${cif("I39", "alianzas activas")}</div>`
      : none("I37"),
    src(
      ii.map((i) => M(i)),
      "I37",
    ),
    "Una operación de crédito es un préstamo de CAF. Una cooperación técnica es un apoyo de CAF para estudios o asistencia. Cada resultado requiere un documento que muestre su vínculo con el Foro. El Foro es uno de varios factores que influyen en estos resultados.",
  );
  seccion(4, r4);
  tabla();
  menu();
  control();
  pintar();
  evolucion();
}
// Sección 5. Lista completa de indicadores
function tabla() {
  const u = (k) => [...new Set(X.indicadores.map((i) => i[k]))];
  $("#fil").innerHTML = `<label>Categoría <select id="fc"><option value="">Todas</option>${u("categoria")
    .map((c) => `<option ${c === fe ? "selected" : ""}>${e(c)}</option>`)
    .join("")}</select></label><label class="int">Área responsable <select id="fp"><option value="">Todas</option>${u(
    "responsable",
  )
    .map((c) => `<option ${c === fr ? "selected" : ""}>${e(c)}</option>`)
    .join("")}</select></label>`;
  $("#tb").innerHTML =
    `<thead><tr><th>Indicador</th>${E.map((y) => `<th class="n">${y}</th>`).join("")}<th class="int">Área responsable</th></tr></thead><tbody>` +
    X.indicadores
      .filter((i) => (!fe || i.categoria === fe) && (!fr || i.responsable === fr))
      .map(
        (i) =>
          `<tr><td><button class="lk" data-id="${e(i.id_indicador)}">${e(i.nombre_corto)}</button></td>${E.map(
            (y) => {
              const m = M(i.id_indicador, y);
              return `<td class="n">${fm(m) ?? '<span class="t">sin dato</span>'}${esR(m) ? '<br><span class="t">personas registradas</span>' : ""}${tag(m) ? "<br>" + tag(m) : ""}</td>`;
            },
          ).join("")}<td class="int">${e(i.responsable)}</td></tr>`,
      )
      .join("") +
    "</tbody>";
}
// Lista de indicadores agrupada por categoría
function menu() {
  const q = $("#bus").value.trim(),
    lim = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
    cat = [...new Set(X.indicadores.map((i) => i.categoria))];
  if (!ind(elegido)) elegido = X.indicadores[0].id_indicador;
  $("#sel").innerHTML = cat
    .map(
      (c) =>
        `<optgroup label="${e(c)}">${X.indicadores
          .filter((i) => i.categoria === c)
          .map(
            (i) =>
              `<option value="${e(i.id_indicador)}" ${i.id_indicador === elegido ? "selected" : ""}>${e(i.nombre_corto)}</option>`,
          )
          .join("")}</optgroup>`,
    )
    .join("");
  $("#lis").innerHTML =
    cat
      .map((c) => {
        const a = X.indicadores.filter((i) => i.categoria === c && lim(i.nombre_corto + " " + c).includes(lim(q)));
        return a.length
          ? `<h4>${e(c)}</h4>` +
              a
                .map(
                  (i) =>
                    `<button type="button" data-ev="${e(i.id_indicador)}" aria-pressed="${i.id_indicador === elegido}">${e(i.nombre_corto)}</button>`,
                )
                .join("")
          : "";
      })
      .join("") || '<p class="s" style="padding:12px 0">Ningún indicador coincide con la búsqueda.</p>';
}
// Escala fija: empieza en cero y tiene cinco tramos iguales con valores redondos.
// Los porcentajes van siempre de 0 a 100 y las calificaciones de 0 a 5
function escala(min, max, uni) {
  if (uni === "porcentaje") max = Math.max(max, 100);
  if (uni === "puntos sobre 5") max = 5;
  const r = Math.max(max, -min) / 5,
    p = 10 ** Math.floor(Math.log10(Math.max(r, 1))),
    d = Math.max(1, [1, 2, 2.5, 4, 5, 10].find((x) => x * p >= r && Number.isInteger(x * p)) * p),
    a = [];
  for (let k = min < 0 ? Math.floor(min / d) : 0; k <= 5; k++) a.push(k * d);
  return a;
}
// Nombre del eje vertical, con la magnitud incluida para que las marcas sean cortas
function nombreEje(uni, div) {
  const u = uni === "USD" ? "dólares (USD)" : uni,
    s = div === 1e9 ? "miles de millones de " + u : div === 1e6 ? "millones de " + u : u;
  return s[0].toUpperCase() + s.slice(1);
}
// Gráfico de líneas de un indicador. La línea une solo cifras comparables
function evolucion() {
  const i = ind(elegido),
    pts = E.map((y) => {
      const m = M(elegido, y),
        r = X.mediciones.find(
          (x) => x.id_indicador === elegido && +x.edicion === y && x.medida === "Recalculado" && has(val(x)),
        ),
        v = val(r || m);
      return { y, m, r, v: has(v) && !isNaN(v) ? +v : null, d: isD(m), reg: esR(m) };
    }),
    con = pts.filter((p) => p.v !== null),
    real = con.filter((p) => !p.d),
    pct = con[0]?.m.unidad === "porcentaje",
    uni = con[0]?.m.unidad,
    f = (v) => (pct ? num(v) + "%" : uni === "USD" ? usd(v) : big(v));
  let g = "";
  if (con.length) {
    const W = Math.max(300, $("#det").clientWidth || 700),
      chico = W < 480,
      H = chico ? 330 : 380,
      ej = escala(Math.min(0, ...con.map((p) => p.v)), Math.max(...con.map((p) => p.v)), uni),
      tope = ej.at(-1),
      div = tope >= 1e9 ? 1e9 : tope >= 1e6 ? 1e6 : 1,
      // Los puntos usan la misma magnitud que el eje
      corto = (v) => (div > 1 ? num(v / div) : f(v)),
      izq = 66,
      lat = chico ? 46 : 90,
      base = H - 56,
      x = (y) => (E.length < 2 ? (izq + W) / 2 : izq + lat + ((y - E[0]) / (E.at(-1) - E[0])) * (W - izq - 2 * lat)),
      yy = (v) => base - ((v - ej[0]) / (tope - ej[0])) * (base - 72);
    g += `<text x="0" y="16" class="ej">${e(nombreEje(uni, div))}</text><text x="${(izq + W) / 2}" y="${H - 6}" text-anchor="middle" class="ej">Edición del Foro</text>`;
    g += ej
      .map(
        (v) =>
          `<line x1="${izq}" x2="${W}" y1="${yy(v)}" y2="${yy(v)}" stroke="${v === 0 ? "#7d8a95" : "#e3e7ec"}"/><text x="${izq - 8}" y="${yy(v) + 4}" text-anchor="end">${num(v / div)}${pct ? "%" : ""}</text>`,
      )
      .join("");
    pts.forEach((p, k) => {
      const a = pts[k - 1];
      if (a && a.v !== null && p.v !== null && a.reg === p.reg)
        g += `<line x1="${x(a.y)}" y1="${yy(a.v)}" x2="${x(p.y)}" y2="${yy(p.v)}" stroke="var(--b)" stroke-width="2.5" ${a.d || p.d ? 'stroke-dasharray="6 5"' : ""}/>`;
    });
    pts.forEach((p, k) => {
      g += `<text x="${x(p.y)}" y="${base + 22}" text-anchor="middle" style="font-size:14px">${p.y}</text>`;
      if (p.v === null) {
        g += `<text x="${x(p.y)}" y="${yy(0) - 10}" text-anchor="middle" class="e">Pendiente</text>`;
        return;
      }
      const est = p.d
        ? "dato de prueba"
        : p.r
          ? "criterio de 2026"
          : p.m.estado === "revisar" && p.m.revisado !== "sí"
            ? "por confirmar"
            : "",
        // Si la línea sube después del punto, la etiqueta se corre a la izquierda
        sube = !chico && pts[k + 1]?.v > p.v && !(pts[k - 1]?.v > p.v),
        mitad = corto(p.v).length * 4.9,
        lx = sube ? x(p.y) + 8 : Math.min(x(p.y), W - mitad),
        an = sube ? "end" : "middle";
      g += `<circle cx="${x(p.y)}" cy="${yy(p.v)}" r="5.5" fill="${p.d ? "#fff" : "var(--b)"}" stroke="${p.d ? "var(--b)" : "#fff"}" stroke-width="2"><title>${p.y}: ${f(p.v)}${est ? ", " + est : ""}</title></circle><text x="${lx}" y="${yy(p.v) - (est ? 29 : 14)}" text-anchor="${an}" class="v">${corto(p.v)}</text>${est ? `<text x="${lx}" y="${yy(p.v) - 13}" text-anchor="${an}" class="e ${est === "por confirmar" ? "rv" : ""}">${est}</text>` : ""}`;
    });
    g = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(i.nombre_corto)}. ${pts.map((p) => `${p.y}: ${p.v === null ? "pendiente" : f(p.v) + (p.d ? ", dato de prueba" : "")}`).join("; ")}">${g}</svg>`;
  }
  const u = real.at(-1),
    ant = real.at(-2),
    unidad = pct || uni === "USD" ? "" : " " + (u?.reg ? "personas registradas" : uni),
    N = [];
  if (con.some((p) => p.reg) && con.some((p) => !p.reg))
    N.push(
      `Las cifras de ${lista(con.filter((p) => p.reg).map((p) => "" + p.y))} cuentan personas registradas y las de ${lista(con.filter((p) => !p.reg).map((p) => "" + p.y))}, asistentes. Por eso la línea se interrumpe.`,
    );
  con
    .filter((p) => p.r)
    .forEach((p) =>
      N.push(
        `La cifra de ${p.y} se recalculó con el criterio de búsqueda de 2026 para poder compararla. El informe original reportó ${f(+val(p.m))}.`,
      ),
    );
  if (/^I(18|19|20|21|22)$/.test(elegido)) N.push("Los informes de 2025 y 2026 usaron búsquedas diferentes. La comparación es aproximada.");
  if (con.length === 1) N.push("Hay una sola cifra. La línea aparecerá cuando haya datos de otra edición.");
  $("#det").innerHTML =
    `<h3>${e(i.nombre_corto)}</h3><p>${e(i.para_que_se_mide)}</p><p class="ult">${u ? `<b>${f(u.v)}</b>${e(unidad)} en ${u.y}${ant ? `, frente a ${f(ant.v)} en ${ant.y}` : ""}` : con.length ? "Este indicador aún no tiene datos reales. La cifra que se muestra es de prueba." : "Este indicador está pendiente."}</p>${g}` +
    (con.length
      ? `<div class="lg">${real.length ? '<span><svg viewBox="0 0 30 12"><line x1="0" x2="30" y1="6" y2="6" stroke="var(--b)" stroke-width="2.5"/><circle cx="15" cy="6" r="4.5" fill="var(--b)"/></svg>Dato de documentos de CAF</span>' : ""}${con.some((p) => p.d) ? '<span><svg viewBox="0 0 30 12"><line x1="0" x2="30" y1="6" y2="6" stroke="var(--b)" stroke-width="2.5" stroke-dasharray="6 5"/><circle cx="15" cy="6" r="4.5" fill="#fff" stroke="var(--b)" stroke-width="2"/></svg>Dato de prueba</span>' : ""}</div>`
      : "") +
    N.map((n) => `<p class="av">${n}</p>`).join("") +
    `<details class="fm"><summary>Fuente y metodología</summary><dl class="nt"><dt>Fuente</dt><dd>${e(src(con.flatMap((p) => [p.m, p.r]), elegido))}</dd><dt>Metodología</dt><dd>${e(i.formula)}</dd></dl></details><div class="des"><button type="button" class="btn" data-dl="uno">Descargar este indicador en Excel</button></div>`;
}
function elegir(id) {
  elegido = id;
  for (const b of document.querySelectorAll("[data-ev]")) b.setAttribute("aria-pressed", b.dataset.ev === id);
  $("#sel").value = id;
  evolucion();
}
function modo(m) {
  for (const b of document.querySelectorAll("[data-modo]")) b.setAttribute("aria-pressed", b.dataset.modo === m);
  $("#evo").hidden = m !== "grafico";
  $("#todos").hidden = m !== "tabla";
  if (m === "grafico") evolucion();
}
$("#lis").onclick = (v) => {
  const b = v.target.closest("[data-ev]");
  if (b) elegir(b.dataset.ev);
};
$("#sel").onchange = (v) => elegir(v.target.value);
$("#bus").oninput = menu;
$("#modo").onclick = (v) => {
  const b = v.target.closest("[data-modo]");
  if (b) modo(b.dataset.modo);
};
// Desde la ficha de una cifra se llega a su gráfico
$("#dg").addEventListener("click", (v) => {
  const b = v.target.closest("[data-ver]");
  if (!b) return;
  $("#dg").close();
  $("#bus").value = "";
  elegido = b.dataset.ver;
  menu();
  modo("grafico");
  abrir("s5");
  const s = $(`[data-ev="${elegido}"]`);
  $("#lis").scrollTop = s.offsetTop - $("#lis").offsetTop - 40;
});
addEventListener("resize", () => abierta === "s5" && evolucion());
// Revisión automática de totales
function control() {
  const L = [],
    DN = { pais: "país", sector: "sector", categoria: "categoría", estado: "estado" };
  E.forEach((y) => {
    const c = X.convocatoria.filter((r) => +r.edicion === y),
      t = c.find((r) => r.dimension === "total");
    if (t)
      [...new Set(c.map((r) => r.dimension))]
        .filter((d) => d !== "total")
        .forEach((d) => {
          const s = sum(
            c.filter((r) => r.dimension === d),
            "registros",
          );
          if (s !== +t.registros)
            L.push(
              `En ${y}, los registros por ${e(DN[d] || d)} suman ${num(s)} y el total registrado es ${num(t.registros)}.`,
            );
        });
    const o = X.oportunidades.filter((r) => +r.edicion === y),
      q = M("I32", y);
    if (has(val(q)) && o.length !== +val(q))
      L.push(
        `En ${y}, la pestaña mediciones indica ${num(val(q))} oportunidades y la pestaña oportunidades tiene ${o.length}.`,
      );
    if (t && has(t.asistentes)) {
      const a = M("I01", y);
      if (+val(a) !== +t.asistentes)
        L.push(
          `En ${y}, la pestaña mediciones indica ${num(val(a))} asistentes y la pestaña convocatoria indica ${num(t.asistentes)}.`,
        );
    }
  });
  X.mediciones.forEach((m) => {
    if (has(val(m)) && m.tipo_dato === "sin_dato")
      L.push(
        `El indicador “${e(m.indicador)}” de ${e(m.edicion)} tiene un valor y conserva la marca sin_dato.`,
      );
    if (has(val(m)) && isNaN(val(m)))
      L.push(`El indicador “${e(m.indicador)}” de ${e(m.edicion)} contiene un texto en la columna de valor.`);
  });
  const s = X.indicadores.filter((i) => i.responsable === "por definir").length;
  $("#ctl").innerHTML =
    `<p>${L.length ? "Estas cifras presentan diferencias dentro de la base de datos." : "Los totales revisados coinciden entre las pestañas de la base de datos."} ${s ? s + " indicadores están pendientes de asignación a un área responsable." : ""}</p>` +
    (L.length ? `<ul>${L.map((x) => `<li>${x}</li>`).join("")}</ul>` : "");
}
// Ficha de cada indicador
function ficha(id) {
  const i = ind(id),
    m = M(id),
    x = X.mediciones.filter((r) => r.id_indicador === id && +r.edicion === Y && r.es_principal !== "sí"),
    sd = !fm(m);
  const D = [
    ["Utilidad", i.para_que_se_mide],
    ["Fuente", src(sd ? [] : [m], id)],
    ["Metodología", i.formula],
    ["Momento de medición", i.momento && String(i.momento).replace(/ \/ /g, ", ")],
    ["Área responsable", INTERNO && i.responsable],
    ["Nota", sd ? "El dato está pendiente de entrega." : m.nota],
    ["Comentario", INTERNO && m?.comentario],
  ].filter((r) => r[1] !== false && has(r[1]));
  $("#dg").innerHTML =
    `<h2 id="dt">${e(i.nombre_corto)}</h2><p style="margin-top:6px">${sd ? `Sin dato en ${Y}` : `<b>${fm(m)}</b> ${!["porcentaje", "USD"].includes(m.unidad) ? e(esR(m) ? "personas registradas" : m.unidad) : ""} en ${Y} ${tag(m)}`}</p><dl>${D.map((r) => `<dt>${r[0]}</dt><dd>${e(r[1])}</dd>`).join("")}</dl>${x.length ? `<h3>Otras cifras disponibles de ${Y}</h3><table><tbody>${x.map((r) => `<tr><td>${e(r.medida === "Recalculado" ? "Cifra con el criterio de búsqueda de 2026" : r.medida)}</td><td class="n">${fm(r) ?? "sin dato"}</td></tr>`).join("")}</tbody></table>` : ""}<form method="dialog" style="margin-top:16px"><button type="button" class="btn" data-ver="${e(id)}">Ver evolución por año</button> <button class="btn">Cerrar</button></form>`;
  $("#dg").showModal();
}
// Eventos de la página
document.addEventListener("click", (v) => {
  const b = v.target.closest("[data-id],[data-y],[data-dim]");
  if (v.target === $("#dg")) return $("#dg").close();
  if (!b) return;
  if (b.dataset.id) ficha(b.dataset.id);
  else if (b.dataset.y) {
    const g = b.parentElement;
    Y = +b.dataset.y;
    draw();
    g.querySelector(`[data-y="${Y}"]`).focus({ preventScroll: true });
  } else {
    dim = b.dataset.dim;
    draw();
    $(`[data-dim="${dim}"]`).focus();
  }
});
document.addEventListener("change", (v) => {
  if (v.target.id === "fc") {
    fe = v.target.value;
    tabla();
    $("#fc").focus();
  }
  if (v.target.id === "fp") {
    fr = v.target.value;
    tabla();
    $("#fp").focus();
  }
});
// Lector de archivos Excel dentro del navegador
async function leer(buf) {
  const d = new DataView(buf),
    td = new TextDecoder(),
    F = {};
  let p = buf.byteLength - 22;
  while (p >= 0 && d.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw Error("El archivo debe tener formato Excel .xlsx.");
  let q = d.getUint32(p + 16, true);
  for (let i = d.getUint16(p + 10, true); i--;) {
    const n = d.getUint16(q + 28, true),
      nm = td.decode(new Uint8Array(buf, q + 46, n));
    F[nm] = [d.getUint16(q + 10, true), d.getUint32(q + 20, true), d.getUint32(q + 42, true)];
    q += 46 + n + d.getUint16(q + 30, true) + d.getUint16(q + 32, true);
  }
  const xml = async (n) => {
    const f = F[n];
    if (!f) return null;
    const o = f[2] + 30 + d.getUint16(f[2] + 26, true) + d.getUint16(f[2] + 28, true);
    let b = new Blob([new Uint8Array(buf, o, f[1])]);
    if (f[0] === 8) b = new Response(b.stream().pipeThrough(new DecompressionStream("deflate-raw")));
    return new DOMParser().parseFromString(await b.text(), "text/xml");
  };
  const T = (n, t) => [...n.getElementsByTagNameNS("*", t)],
    tx = (n) =>
      T(n, "t")
        .filter((t) => t.parentNode.localName !== "rPh")
        .map((t) => t.textContent)
        .join("");
  const wb = await xml("xl/workbook.xml"),
    rl = await xml("xl/_rels/workbook.xml.rels"),
    ss = await xml("xl/sharedStrings.xml"),
    S = ss ? T(ss, "si").map(tx) : [],
    R = {};
  T(rl, "Relationship").forEach((r) => (R[r.getAttribute("Id")] = r.getAttribute("Target")));
  const out = {};
  for (const s of T(wb, "sheet")) {
    const nm = s.getAttribute("name");
    if (!TABS.includes(nm)) continue;
    let t = R[s.getAttribute("r:id")];
    t = t[0] === "/" ? t.slice(1) : "xl/" + t;
    const x = await xml(t);
    let H;
    out[nm] = [];
    for (const r of T(x, "row")) {
      const a = [];
      for (const c of T(r, "c")) {
        let k = 0;
        for (const l of c.getAttribute("r").replace(/\d/g, "")) k = k * 26 + l.charCodeAt(0) - 64;
        const y = c.getAttribute("t"),
          v = T(c, "v")[0]?.textContent;
        a[k - 1] =
          y === "s"
            ? S[+v]
            : y === "inlineStr"
              ? tx(c)
              : v === undefined || v === ""
                ? null
                : y === "str" || y === "e"
                  ? v
                  : +v;
      }
      if (!H) H = a;
      else if (a.some(has)) {
        const o = {};
        H.forEach((h, i) => {
          if (h) o[h] = a[i] ?? null;
        });
        out[nm].push(o);
      }
    }
  }
  const f = TABS.filter((t) => !out[t]);
  if (f.length) throw Error("Faltan las pestañas " + f.join(", ") + ".");
  const col = {
    indicadores: ["id_indicador", "nombre_corto", "categoria", "responsable"],
    mediciones: [
      "id_indicador",
      "edicion",
      "es_principal",
      "valor",
      "unidad",
      "tipo_dato",
      "estado",
      "valor_corregido",
    ],
    convocatoria: ["edicion", "dimension", "valor", "registros", "aprobados", "asistentes"],
  };
  for (const t in col) {
    const g = col[t].filter((c) => !out[t][0] || !(c in out[t][0]));
    if (g.length) throw Error(`En la pestaña ${t} faltan las columnas ${g.join(", ")}.`);
  }
  return out;
}
// Botones para cargar el Excel y guardar el tablero
$("#up").onclick = () => $("#fi").click();
$("#fi").onchange = async (v) => {
  const f = v.target.files[0];
  if (!f) return;
  const old = X,
    oy = Y;
  try {
    X = await leer(await f.arrayBuffer());
    Y = 0;
    draw();
    $("#msg").textContent = `Se cargó ${f.name}. Guarde el tablero para conservar los cambios.`;
  } catch (x) {
    X = old;
    Y = oy;
    draw();
    $("#msg").textContent = "La carga falló. " + x.message + " El tablero conserva los datos anteriores.";
  }
  v.target.value = "";
};
$("#sv").onclick = () => {
  $("#datos").textContent = JSON.stringify(X).replace(/</g, "\\u003c");
  $("#msg").textContent = "";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["<!DOCTYPE html>\n" + document.documentElement.outerHTML], { type: "text/html" }),
  );
  a.download = "Tablero_Foro_CAF.html";
  a.click();
  $("#msg").textContent = "El tablero se guardó en la carpeta de descargas.";
};
draw();

// Los gráficos se imprimen con su fuente y metodología
let plegadas = [];
addEventListener("beforeprint", () => {
  plegadas = [...document.querySelectorAll(".fm:not([open])")];
  plegadas.forEach((d) => (d.open = true));
});
addEventListener("afterprint", () => plegadas.forEach((d) => (d.open = false)));

// Descarga de datos en Excel. Las columnas internas de revisión quedan fuera
const fuente = (r) => (r.tipo_dato === "dummy" ? "Dato inventado para mostrar el diseño" : NM[r.archivo_origen] || r.archivo_origen);
const TIPO = { real: "Real", calculado: "Calculado", estimado: "Estimado", dummy: "Dato de prueba", sin_dato: "Sin dato" };
const NOMBRES = {
  pais: "País",
  sector: "Sector",
  categoria: "Categoría",
  estado: "Estado",
  total: "Total",
  participacion_previa: "Participación previa",
  resultado: "Resultado",
  preservar: "Qué conservar",
  mejorar: "Qué mejorar",
  resumen: "Resumen",
  resumen_recalculado: "Resumen con el criterio de búsqueda de 2026",
  medio: "Medio",
  mensaje_clave: "Mensaje clave",
  eco_social: "Eco en redes sociales",
  menciones_por_red: "Menciones por red",
  cobertura_por_pais: "Cobertura por país",
  contactos_por_participante: "Contactos por participante",
  mantuvo_contacto: "Mantuvo el contacto",
  acuerdo: "Acuerdo",
};
const nom = (k) => (r) => NOMBRES[r[k]] || r[k];
const ED = ["Edición", "edicion"],
  FIN = [
    ["Tipo de dato", (r) => TIPO[r.tipo_dato] || r.tipo_dato],
    ["Fuente", fuente],
  ];
// Cada hoja tiene nombre, tabla de origen, columnas y un filtro opcional
const HOJAS = {
  convocatoria: ["Convocatoria", "convocatoria", [ED, ["Clasificación", nom("dimension")], ["Valor", "valor"], ["Registros", "registros"], ["Aprobados", "aprobados"], ["Asistentes", "asistentes"], ...FIN]],
  actividades: ["Actividades", "actividades", [ED, ["Actividad", "actividad"], ["Tipo", "tipo"], ["Cantidad", "cantidad"], ["Asistentes", "asistentes"], ["Respuestas de encuesta", "respuestas_encuesta"], ["Calificación promedio de 1 a 5", "satisfaccion_promedio_1a5"], ...FIN]],
  medios: ["Medios", "medios", [ED, ["Tema", nom("bloque")], ["Detalle", "item"], ["Valor", "valor"], ["Unidad", "unidad"], ["Término buscado", "termino_buscado"], ["Desde", "desde"], ["Hasta", "hasta"], ...FIN]],
  digital: ["Página web y video", "digital", [ED, ["Canal", "canal"], ["Medida", "metrica"], ["Valor", "valor"], ["Desde", "desde"], ["Hasta", "hasta"], ...FIN]],
  satisfaccion: ["Satisfacción", "satisfaccion", [ED, ["Pregunta", "pregunta"], ["Opción", "opcion"], ["Respuestas", "respuestas"], ...FIN]],
  encuesta: ["Encuesta 2026", "encuesta_2026", [ED, ["Pregunta", nom("pregunta")], ["Ámbito", "ambito"], ["Categoría", (r) => lb(r.categoria)], ["Menciones", "menciones"], ["Respuestas totales", "respuestas_totales"], ["Porcentaje", "porcentaje"], ...FIN]],
  contactos: ["Contactos y acuerdos", "relacionamiento", [ED, ["Tema", nom("bloque")], ["Detalle", "item"], ["Momento", "corte"], ["Valor", "valor"], ["Total de respuestas", "base"], ...FIN], (r) => r.bloque !== "mantuvo_contacto"],
  mantuvo: ["Contactos después del Foro", "relacionamiento", [ED, ["Tema", nom("bloque")], ["Detalle", "item"], ["Momento", "corte"], ["Valor", "valor"], ["Total de respuestas", "base"], ...FIN], (r) => r.bloque === "mantuvo_contacto"],
  oportunidades: ["Oportunidades", "oportunidades", [ED, ["Código", "id_oportunidad"], ["Tipo", "tipo"], ["País", "pais"], ["Sector", "sector_tema"], ["Etapa", "etapa"], ["Monto potencial en USD", "monto_potencial_usd"], ["En cartera a los 3 meses", "en_pipeline_3m"], ["En cartera a los 6 meses", "en_pipeline_6m"], ...FIN]],
  rueda: ["Rueda de negocios", "rueda_negocios", [ED, ["Rueda", "rueda"], ["Rol", "rol"], ["Clasificación", nom("dimension")], ["Detalle", "item"], ["Medida", "medida"], ["Cantidad", "cantidad"], ...FIN]],
  resultados: ["Resultados", "impacto", [ED, ["Código", "id_resultado"], ["Tipo", "tipo"], ["Nombre", "nombre"], ["Estado", "estado"], ["Monto en USD", "monto_usd"], ["Momento", "corte"], ...FIN]],
  mediciones: ["Cifras por indicador", "mediciones", [["Código", "id_indicador"], ["Indicador", "indicador"], ED, ["Momento", "corte"], ["Medida", "medida"], ["Valor", val], ["Unidad", "unidad"], ["Por confirmar", (r) => (r.estado === "revisar" && r.revisado !== "sí" ? "sí" : "no")], ...FIN]],
  indicadores: ["Definición de indicadores", "indicadores", [["Código", "id_indicador"], ["Indicador", "nombre_corto"], ["Nivel", "nivel"], ["Categoría", "categoria"], ["Para qué se mide", "para_que_se_mide"], ["Cálculo", "formula"], ["Unidad", "unidad"], ["Momento", "momento"], ["Fuente", cl]]],
};
const DESCARGAS = {
  s1: ["Participacion", ["convocatoria", "actividades"]],
  s7: ["Difusion", ["medios", "digital"]],
  s2: ["Satisfaccion_y_contactos", ["satisfaccion", "encuesta", "contactos", "oportunidades"]],
  s6: ["Rueda_de_negocios", ["rueda"]],
  s3: ["Seguimiento", ["mantuvo", "oportunidades"]],
  s4: ["Resultados", ["resultados"]],
  s5: ["Indicadores", ["mediciones", "indicadores"]],
  todo: ["Todos_los_datos", Object.keys(HOJAS)],
};
HOJAS.una = [HOJAS.mediciones[0], "mediciones", HOJAS.mediciones[2], (r) => r.id_indicador === elegido];
DESCARGAS.uno = ["Indicador", ["una"]];
// Arma un archivo ZIP sin compresión, que es el formato base de un .xlsx
function zip(archivos) {
  const te = new TextEncoder(),
    crc = (b) => {
      let c = -1;
      for (const x of b) {
        c ^= x;
        for (let k = 8; k--;) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
      }
      return (c ^ -1) >>> 0;
    },
    partes = [],
    indice = [];
  let pos = 0,
    largo = 0;
  for (const [nombre, texto] of archivos) {
    const n = te.encode(nombre),
      b = te.encode(texto),
      cab = (central) => {
        const d = new DataView(new ArrayBuffer(central ? 46 : 30)),
          o = central ? 2 : 0;
        d.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
        if (central) d.setUint16(4, 20, true);
        d.setUint16(4 + o, 20, true);
        d.setUint16(6 + o, 0x800, true);
        d.setUint16(12 + o, 0x21, true);
        d.setUint32(14 + o, crc(b), true);
        d.setUint32(18 + o, b.length, true);
        d.setUint32(22 + o, b.length, true);
        d.setUint16(26 + o, n.length, true);
        if (central) d.setUint32(42, pos, true);
        return d.buffer;
      };
    partes.push(cab(false), n, b);
    indice.push(cab(true), n);
    pos += 30 + n.length + b.length;
    largo += 46 + n.length;
  }
  const f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true);
  f.setUint16(8, archivos.length, true);
  f.setUint16(10, archivos.length, true);
  f.setUint32(12, largo, true);
  f.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, f.buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
function libro(clave) {
  const hojas = DESCARGAS[clave][1].map((h) => {
    const [nombre, tabla, col, filtro = () => true] = HOJAS[h];
    return [
      nombre,
      [
        col.map((c) => c[0]),
        ...X[tabla].filter(filtro).map((r) => col.map((c) => (typeof c[1] === "function" ? c[1](r) : r[c[1]]))),
      ],
    ];
  });
  hojas.unshift([
    "Léeme",
    [
      ["Tema", "Detalle"],
      ["Contenido", "Datos del tablero de resultados del Foro Económico Internacional América Latina y el Caribe."],
      ["Ediciones", lista(E.map(String))],
      ["Dato de prueba", "Cifra inventada para mostrar el diseño del tablero. No debe citarse."],
      ["Calculado", "Cifra obtenida a partir de los documentos de origen."],
      ["Estimado", "Cifra aproximada. No proviene de un conteo directo."],
      ["Uso", "Este archivo es de consulta. Para actualizar el tablero se usa la base de datos original en Excel."],
    ],
  ]);
  if (DESCARGAS[clave][1].includes("rueda"))
    hojas[0][1].push(["Rueda de negocios", `No hay información de ${lista(SIN_RUEDA.map(String))}.`]);
  const xe = (v) => e(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""),
    xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',
    ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    of_ = "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    pk = "http://schemas.openxmlformats.org/package/2006/",
    tipo = "application/vnd.openxmlformats-officedocument.spreadsheetml.",
    celda = (v, s) =>
      !has(v)
        ? "<c/>"
        : typeof v === "number"
          ? `<c><v>${v}</v></c>`
          : `<c t="inlineStr"${s ? ' s="1"' : ""}><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
  return zip([
    [
      "[Content_Types].xml",
      `${xml}<Types xmlns="${pk}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${tipo}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${tipo}styles+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${tipo}worksheet+xml"/>`).join("")}</Types>`,
    ],
    [
      "_rels/.rels",
      `${xml}<Relationships xmlns="${pk}relationships"><Relationship Id="rId1" Type="${of_}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      `${xml}<workbook xmlns="${ns}" xmlns:r="${of_}"><sheets>${hojas.map((h, i) => `<sheet name="${xe(h[0])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `${xml}<Relationships xmlns="${pk}relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${of_}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${hojas.length + 1}" Type="${of_}/styles" Target="styles.xml"/></Relationships>`,
    ],
    [
      "xl/styles.xml",
      `${xml}<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF085379"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    ],
    ...hojas.map(([, filas], i) => [
      `xl/worksheets/sheet${i + 1}.xml`,
      `${xml}<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${filas[0].map((_, c) => `<col min="${c + 1}" max="${c + 1}" customWidth="1" width="${Math.min(60, Math.max(...filas.map((f) => String(f[c] ?? "").length)) + 3)}"/>`).join("")}</cols><sheetData>${filas.map((f, k) => `<row>${f.map((v) => celda(v, !k)).join("")}</row>`).join("")}</sheetData></worksheet>`,
    ]),
  ]);
}
document.addEventListener("click", (v) => {
  const b = v.target.closest("[data-dl]");
  if (!b) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(libro(b.dataset.dl));
  a.download = `Foro_CAF_${DESCARGAS[b.dataset.dl][0]}${b.dataset.dl === "uno" ? "_" + elegido : ""}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
});
$("#pdf").onclick = () => print();
