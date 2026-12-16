(function () {
  const NUM_WHATSAPP = "5545998075664";
  const $ = (id) => document.getElementById(id);

  const campoData = $("data");
  const hoje = new Date();
  const pad = (n) => String(n).padStart(2, "0");

  // Define data mínima como hoje
  campoData.min = `${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}-${pad(hoje.getDate())}`;

  function fmtData(v) {
    const p = v.split("-");
    return `${p[2]}/${p[1]}/${p[0]}`;
  }

  let estadoAgenda = { semana: [6, 0], dias: [], horas: {} };
  try {
    const raw = $("estado")?.textContent;
    if (raw) estadoAgenda = JSON.parse(raw);
  } catch (e) {
    console.error("Erro ao carregar estado da agenda:", e);
  }

  function parseData(s) {
    const p = s.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function fechadoDia(dt) {
    return Boolean(
      dt &&
      (estadoAgenda.semana.indexOf(parseData(dt).getDay()) > -1 ||
        estadoAgenda.dias.indexOf(dt) > -1)
    );
  }

  function slotFechado(dt, h) {
    return fechadoDia(dt) || ((estadoAgenda.horas[dt] || []).indexOf(h) > -1);
  }

  let selDia = null;
  const HORARIOS = ["08:00", "09:30", "11:00", "13:30", "15:00", "16:30"];
  const DIAS_NOMES = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MESES_NOMES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

  function criarEl(tag, txt, cls) {
    const e = document.createElement(tag);
    if (txt != null) e.textContent = txt;
    if (cls) e.className = cls;
    return e;
  }

  function renderLivres() {
    const box = $("livres");
    if (!box) return;

    const antigo = box.querySelector(".rolo");
    const scrollPos = antigo ? antigo.scrollLeft : 0;
    box.textContent = "";

    if (campoData.value) selDia = campoData.value;

    box.appendChild(criarEl("h2", "Escolha o dia"));
    box.appendChild(criarEl("p", "Deslize para o lado e toque no dia desejado."));

    const rolo = criarEl("div", null, "rolo");
    const base = parseData(campoData.min);

    for (let i = 0; i < 30; i++) {
      const x = new Date(base);
      x.setDate(base.getDate() + i);
      const chave = `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
      const livres = HORARIOS.filter((s) => !slotFechado(chave, s)).length;

      const btn = criarEl("button", null, "dia2" + (chave === selDia ? " on" : "") + (livres ? "" : " cheio"));
      btn.type = "button";
      btn.appendChild(criarEl("small", DIAS_NOMES[x.getDay()]));
      btn.appendChild(criarEl("strong", pad(x.getDate())));
      btn.appendChild(criarEl("small", MESES_NOMES[x.getMonth()]));
      btn.appendChild(criarEl("em", livres ? `${livres} ${livres === 1 ? "livre" : "livres"}` : "fechado"));

      btn.addEventListener("click", function () {
        selDia = chave;
        campoData.value = chave;
        $("hora").value = "";
        atualizar();
      });

      rolo.appendChild(btn);
    }

    box.appendChild(rolo);
    rolo.scrollLeft = scrollPos;

    if (selDia) {
      const dt = parseData(selDia);
      const selHora = $("hora").value;

      box.appendChild(criarEl("h3", `${DIAS_NOMES[dt.getDay()]}, ${pad(dt.getDate())}/${pad(dt.getMonth() + 1)} · escolha o horário`));

      const gridSlots = criarEl("div", null, "slots");
      HORARIOS.forEach(function (s) {
        const fe = slotFechado(selDia, s);
        const btnHora = criarEl("button", s, s === selHora && !fe ? "sel" : "");
        btnHora.type = "button";

        if (fe) {
          btnHora.disabled = true;
          btnHora.appendChild(criarEl("small", "fechado"));
        } else {
          btnHora.addEventListener("click", function () {
            $("hora").value = s;
            atualizar();
            $("f").style.display = "block";
            $("f").scrollIntoView({ behavior: "smooth", block: "start" });
          });
        }
        gridSlots.appendChild(btnHora);
      });

      box.appendChild(gridSlots);

      if (fechadoDia(selDia)) {
        box.appendChild(criarEl("p", "A empresa não atende neste dia. Escolha outro dia."));
      }
    }
  }

  function atualizar() {
    const dt = campoData.value;
    const selectHora = $("hora");

    Array.prototype.forEach.call(selectHora.options, function (o) {
      if (!o.dataset.h) o.dataset.h = o.value;
      if (!o.dataset.h) return;

      o.value = o.dataset.h;
      const fechado = Boolean(dt && slotFechado(dt, o.dataset.h));
      o.disabled = fechado;
      o.textContent = o.dataset.h + (fechado ? " (indisponível)" : "");
    });

    if (selectHora.selectedOptions[0] && selectHora.selectedOptions[0].disabled) {
      selectHora.value = "";
    }

    $("disp").textContent = fechadoDia(dt) ? "A empresa não atende neste dia. Escolha outra data." : "";
    renderLivres();
  }

  campoData.addEventListener("change", atualizar);
  atualizar();

  // Envio do formulário via WhatsApp
  $("f").addEventListener("submit", function (e) {
    e.preventDefault();

    const servico = document.querySelector("input[name=servico]:checked")?.value || "Serviço";
    const valores = {
      data: campoData.value,
      hora: $("hora").value,
      nome: $("nome").value.trim(),
      tel: $("tel").value.trim(),
      end: $("end").value.trim(),
      obs: $("obs").value.trim()
    };

    if (!valores.data || !valores.hora || !valores.nome || valores.tel.replace(/\D/g, "").length < 10 || !valores.end) {
      $("err").textContent = "Preencha data, horário, nome, telefone com DDD e endereço.";
      return;
    }

    if (valores.data < campoData.min) {
      $("err").textContent = "Escolha uma data a partir de hoje.";
      return;
    }

    if (slotFechado(valores.data, valores.hora)) {
      $("err").textContent = "Esse horário não está disponível. Escolha outro.";
      atualizar();
      return;
    }

    $("err").textContent = "";

    const msg =
      `Olá! Quero agendar uma higienização.\n\n` +
      `Serviço: ${servico}\n` +
      `Data: ${fmtData(valores.data)}\n` +
      `Horário: ${valores.hora}\n` +
      `Nome: ${valores.nome}\n` +
      `Telefone: ${valores.tel}\n` +
      `Endereço: ${valores.end}` +
      (valores.obs ? `\nDetalhes: ${valores.obs}` : "");

    const linhasResumo = [
      ["Serviço", servico],
      ["Data", fmtData(valores.data)],
      ["Horário", valores.hora],
      ["Nome", valores.nome],
      ["Telefone", valores.tel],
      ["Endereço", valores.end]
    ];
    if (valores.obs) linhasResumo.push(["Detalhes", valores.obs]);

    const listaResumo = $("resumo");
    listaResumo.textContent = "";

    linhasResumo.forEach(function (r) {
      const li = document.createElement("li");
      const spanTitulo = document.createElement("span");
      spanTitulo.textContent = r[0];
      const spanValor = document.createElement("span");
      spanValor.textContent = r[1];
      li.appendChild(spanTitulo);
      li.appendChild(spanValor);
      listaResumo.appendChild(li);
    });

    $("wa").href = "https://wa.me/" + NUM_WHATSAPP + "?text=" + encodeURIComponent(msg);
    $("f").style.display = "none";
    $("done").classList.add("show");
  });

  $("voltar").addEventListener("click", function () {
    $("done").classList.remove("show");
    $("f").style.display = "block";
  });
})();
