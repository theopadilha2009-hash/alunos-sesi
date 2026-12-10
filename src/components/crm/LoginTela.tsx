"use client";

import { useActionState, useEffect, useState } from "react";
import {
  ativarAcessoAction,
  cadastroAction,
  loginAction,
} from "@/app/acoes-crm";
import { Roseta } from "@/components/Roseta";
import { Selecao } from "@/components/Selecao";
import { aoSetasDasAbas } from "@/lib/abas";
import { DOMINIO_EMAIL_ESCOLA } from "@/lib/limites";
import { TURMAS_OFICIAIS } from "@/lib/turmas";

/**
 * Põe o domínio da escola no campo de usuário.
 *
 * O aluno digita só a parte local — `arthur_oliveira150` — e esquece o resto,
 * e aí o login dele deixa de ser o e-mail que a escola deu. No celular, digitar
 * `@estudante.sesisenai.org.br` são 26 caracteres a mais para errar.
 *
 * Não mexe em campo vazio (não há o que completar) nem em campo que já tem `@`
 * (o aluno digitou o endereço inteiro, ou escolheu outro usuário).
 */
function completarDominio(idCampo: string) {
  const campo = document.getElementById(idCampo) as HTMLInputElement | null;
  if (!campo) return;
  const valor = campo.value.trim();
  if (!valor || valor.includes("@")) {
    campo.focus();
    return;
  }
  campo.value = `${valor}@${DOMINIO_EMAIL_ESCOLA}`;
  campo.focus();
}

export function LoginTela() {
  const [modo, setModo] = useState<"login" | "cadastro" | "ativar">("login");

  // Os campos do login são controlados: o React 19 reseta o <form> depois de
  // uma server action, e o aluno perdia usuário e senha a cada recusa. O
  // estado sobrevive ao reset; os outros dois formulários seguem não
  // controlados porque a queixa era do login.
  const [usuarioLogin, setUsuarioLogin] = useState("");
  const [senhaLogin, setSenhaLogin] = useState("");
  const [erroAtivo, setErroAtivo] = useState(false);

  const [estadoLogin, formActionLogin, carregandoLogin] = useActionState(loginAction, {
    ok: false,
  });

  // O tremor é por tentativa: o estado da action muda a cada retorno, mesmo
  // quando a mensagem é a mesma. `onAnimationEnd` desarma para o próximo erro.
  useEffect(() => {
    if (estadoLogin.mensagem) setErroAtivo(true);
  }, [estadoLogin]);

  const [estadoCadastro, formActionCadastro, carregandoCadastro] = useActionState(
    cadastroAction,
    { ok: false },
  );

  const [estadoAtivar, formActionAtivar, carregandoAtivar] = useActionState(
    ativarAcessoAction,
    { ok: false },
  );

  return (
    <div className="login-tela-container">
      <div className="login-mesh-glow" aria-hidden="true" />

      <div
        className={`login-card ${erroAtivo ? "login-card-erro" : ""}`.trim()}
        onAnimationEnd={() => setErroAtivo(false)}
      >
        <header className="login-topo">
          <div className="login-marca">
            <Roseta tamanho={38} iconeApenas />
            <div>
              <span className="login-titulo-marca">Alunos SESI</span>
              <span className="login-sub-marca">CRM & portfólio escolar</span>
            </div>
          </div>
          <p className="login-subtexto">
            {modo === "login"
              ? "Entre com sua conta para acessar seu portfólio, projetos e gerenciar criações."
              : modo === "cadastro"
                ? "Crie seu acesso direto para montar seu perfil personalizado no portfólio."
                : "Você já está na lista da turma: use o código do seu professor para assumir o seu perfil."}
          </p>
        </header>

        {/* Abas Entrar / Criar Conta */}
        <div className="login-abas" role="tablist">
          <button
            type="button"
            id="login-tab-login"
            className={`login-aba-btn ${modo === "login" ? "login-aba-ativa" : ""}`}
            onClick={() => setModo("login")}
            onKeyDown={aoSetasDasAbas}
            role="tab"
            aria-selected={modo === "login"}
            aria-controls="login-painel-login"
            tabIndex={modo === "login" ? 0 : -1}
          >
            Entrar
          </button>
          <button
            type="button"
            id="login-tab-cadastro"
            className={`login-aba-btn ${modo === "cadastro" ? "login-aba-ativa" : ""}`}
            onClick={() => setModo("cadastro")}
            onKeyDown={aoSetasDasAbas}
            role="tab"
            aria-selected={modo === "cadastro"}
            aria-controls="login-painel-cadastro"
            tabIndex={modo === "cadastro" ? 0 : -1}
          >
            Criar Conta
          </button>
        </div>

        <div
          id="login-painel-login"
          role="tabpanel"
          aria-labelledby="login-tab-login"
          style={{ display: modo === "login" ? "block" : "none" }}
        >
          <form
            action={formActionLogin}
            className="login-form"
            onSubmit={() => setErroAtivo(false)}
          >
            {estadoLogin.mensagem ? (
              <p id="login-erro" className="recado recado-erro" role="alert">
                {estadoLogin.mensagem}
              </p>
            ) : null}

            <div className="campo">
              <label htmlFor="login-user">E-mail da Escola ou Usuário</label>
              <input
                id="login-user"
                name="username"
                type="text"
                placeholder="Ex.: theo ou theo@estudante.sesisenai.org.br"
                value={usuarioLogin}
                onChange={(e) => setUsuarioLogin(e.target.value)}
                aria-invalid={estadoLogin.mensagem ? true : undefined}
                aria-describedby={estadoLogin.mensagem ? "login-erro" : undefined}
                required
                autoComplete="username"
              />
            </div>

            <div className="campo">
              <label htmlFor="login-pass">Senha</label>
              <input
                id="login-pass"
                name="senha"
                type="password"
                placeholder="Sua senha de acesso"
                value={senhaLogin}
                onChange={(e) => setSenhaLogin(e.target.value)}
                aria-invalid={estadoLogin.mensagem ? true : undefined}
                aria-describedby={estadoLogin.mensagem ? "login-erro" : undefined}
                required
                autoComplete="current-password"
              />
              {/* O gerenciador de senhas do navegador reenche este campo com a
                  senha que ele guardou para o endereço. Depois que o projeto
                  Supabase foi trocado (04/11), essa senha antiga passou a
                  chegar no servidor e o login respondia "incorreto" com o
                  texto certo na tela. O aviso abaixo é a saída visível: o
                  navegador não deixa o app apagar o que ele guardou. */}
              <button
                type="button"
                className="login-limpar-senha"
                onClick={(e) => {
                  const campo = e.currentTarget
                    .closest(".campo")
                    ?.querySelector<HTMLInputElement>("input[type='password']");
                  if (!campo) return;
                  setSenhaLogin("");
                  campo.value = "";
                  campo.focus();
                }}
              >
                Limpar senha salva pelo navegador
              </button>
            </div>

            <button
              type="submit"
              className="botao botao-primario-grande w-full"
              disabled={carregandoLogin}
            >
              {carregandoLogin ? "Entrando…" : "Acessar o CRM →"}
            </button>

            {/* A ativação por código saiu das abas (pedido do Théo, 10/12):
                é o caminho de poucos, e como aba disputava espaço com o
                "Entrar". Continua aqui para o aluno que o professor importou. */}
            <button
              type="button"
              className="login-limpar-senha"
              onClick={() => setModo("ativar")}
            >
              Recebi um código do professor
            </button>
          </form>
        </div>

        <div
          id="login-painel-cadastro"
          role="tabpanel"
          aria-labelledby="login-tab-cadastro"
          style={{ display: modo === "cadastro" ? "block" : "none" }}
        >
          <form action={formActionCadastro} className="login-form">
            {estadoCadastro.mensagem ? (
              <p className="recado recado-erro" role="alert">
                {estadoCadastro.mensagem}
              </p>
            ) : null}

            <div className="campo">
              <label htmlFor="cad-nome">Seu Nome Completo</label>
              <input
                id="cad-nome"
                name="nome"
                type="text"
                placeholder="Ex.: Theo Padilha"
                required
              />
            </div>

            <div className="campo">
              <label htmlFor="cad-sala">Sua Sala / Turma</label>
              <Selecao
                id="cad-sala"
                name="sala"
                defaultValue="DSM3"
                required
                opcoes={TURMAS_OFICIAIS.map((t) => ({
                  valor: t,
                  rotulo: t === "DSM3" ? `${t} (Turma Principal)` : t,
                }))}
              />
              <span className="dica-campo">Selecione sua turma oficial no SESI SENAI.</span>
            </div>

            <div className="linha-campos">
              <div className="campo">
                <label htmlFor="cad-user">E-mail da Escola ou Usuário</label>
                <input
                  id="cad-user"
                  name="username"
                  type="text"
                  placeholder="seu.nome ou seu e-mail"
                  required
                />
                <span className="dica-campo">
                  Pode ser o seu e-mail da escola.{" "}
                  <button
                    type="button"
                    className="dica-acao"
                    onClick={() => completarDominio("cad-user")}
                  >
                    Completar com @{DOMINIO_EMAIL_ESCOLA}
                  </button>
                </span>
              </div>

              <div className="campo">
                <label htmlFor="cad-pass">Senha (mínimo 8 caracteres)</label>
                <input
                  id="cad-pass"
                  name="senha"
                  type="password"
                  placeholder="Crie sua senha"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="botao botao-primario-grande w-full"
              disabled={carregandoCadastro}
            >
              {carregandoCadastro ? "Criando conta…" : "Criar Conta & Entrar no CRM →"}
            </button>
          </form>
        </div>

        <div
          id="login-painel-ativar"
          aria-label="Ativar acesso com código"
          style={{ display: modo === "ativar" ? "block" : "none" }}
        >
          <form action={formActionAtivar} className="login-form">
            {estadoAtivar.mensagem ? (
              <p className="recado recado-erro" role="alert">
                {estadoAtivar.mensagem}
              </p>
            ) : null}

            <div className="campo">
              <label htmlFor="atv-codigo">Código de Ativação</label>
              <input
                id="atv-codigo"
                name="codigo"
                type="text"
                placeholder="SESI-XXXX-XXXX"
                required
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
              {/* O código é ditado pelo professor. O alfabeto não tem I, L, O
                  nem U justamente para não haver dúvida em voz alta, e o que
                  o aluno digitar no lugar delas é dobrado de volta. */}
              <span className="dica-campo">
                Peça o código ao seu professor. Ele expira em 7 dias.
              </span>
            </div>

            <div className="campo">
              <label htmlFor="atv-user">Usuário de Login</label>
              <input
                id="atv-user"
                name="username"
                type="text"
                placeholder="Seu usuário ou e-mail"
                required
                autoComplete="username"
              />
              <span className="dica-campo">
                Pode ser o seu e-mail da escola.{" "}
                <button
                  type="button"
                  className="dica-acao"
                  onClick={() => completarDominio("atv-user")}
                >
                  Completar com @{DOMINIO_EMAIL_ESCOLA}
                </button>
              </span>
            </div>

            <div className="campo">
              <label htmlFor="atv-pass">Crie sua Senha</label>
              <input
                id="atv-pass"
                name="senha"
                type="password"
                placeholder="Mínimo de 8 caracteres"
                required
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              className="botao botao-primario-grande w-full"
              disabled={carregandoAtivar}
            >
              {carregandoAtivar ? "Ativando…" : "Ativar meu acesso →"}
            </button>

            <button
              type="button"
              className="login-limpar-senha"
              onClick={() => setModo("login")}
            >
              ← Voltar para entrar
            </button>
          </form>
        </div>

        <footer className="login-rodape-card">
          <span>Ambiente Escolar Seguro · Rede SESI Tech 2026</span>
        </footer>
      </div>
    </div>
  );
}
