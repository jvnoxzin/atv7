// API simulada (gratuita). Aceita POST, mas não grava de verdade.
const API_URL = 'https://jsonplaceholder.typicode.com';

const $ = (id) => document.getElementById(id);

// Busca JSON e trata erros HTTP (fetch só rejeita em falha de rede).
async function buscarJSON(url, opcoes) {
  const resposta = await fetch(url, opcoes);
  if (!resposta.ok) {
    throw new Error('Erro ' + resposta.status + ' ao acessar ' + url);
  }
  return resposta.json();
}

function mostrarStatus(texto, erro) {
  const el = $('status');
  el.textContent = texto;
  el.hidden = !texto;
  el.classList.toggle('erro', Boolean(erro));
}

// ---------- Página de listagem (GET /posts) ----------
async function iniciarListagem() {
  try {
    const posts = await buscarJSON(API_URL + '/posts');
    const lista = $('lista-posts');
    posts.forEach((post) => {
      const card = document.createElement('a');
      card.className = 'card';
      card.href = 'post.html?id=' + encodeURIComponent(post.id);

      const titulo = document.createElement('h2');
      titulo.textContent = post.title;
      const resumo = document.createElement('p');
      resumo.textContent = post.body.slice(0, 90) + '...';
      const mais = document.createElement('span');
      mais.textContent = 'Ler post →';

      card.append(titulo, resumo, mais);
      lista.appendChild(card);
    });
    mostrarStatus('');
  } catch (erro) {
    mostrarStatus('Não foi possível carregar os posts. Verifique sua conexão e tente de novo.', true);
    console.error(erro);
  }
}

// ---------- Página de detalhe ----------
function criarComentario(c) {
  const bloco = document.createElement('div');
  bloco.className = 'comentario';
  const nome = document.createElement('strong');
  nome.textContent = c.name;
  const email = document.createElement('small');
  email.textContent = c.email;
  const texto = document.createElement('p');
  texto.textContent = c.body;
  bloco.append(nome, email, texto);
  return bloco;
}

function atualizarContador() {
  $('contador').textContent = $('lista-comentarios').children.length;
}

async function iniciarPost() {
  const id = new URLSearchParams(location.search).get('id');
  if (!/^\d+$/.test(id || '')) {
    mostrarStatus('Post inválido. Volte e escolha um post da lista.', true);
    return;
  }

  try {
    // Requisições simultâneas: post e comentários em paralelo.
    const [post, comentarios] = await Promise.all([
      buscarJSON(API_URL + '/posts/' + id),
      buscarJSON(API_URL + '/posts/' + id + '/comments')
    ]);

    document.title = post.title + ' | Blog Fetch API';
    $('post-titulo').textContent = post.title;
    $('post-corpo').textContent = post.body;
    comentarios.forEach((c) => $('lista-comentarios').appendChild(criarComentario(c)));
    atualizarContador();

    $('post').hidden = false;
    $('area-comentarios').hidden = false;
    mostrarStatus('');
    $('form-comentario').addEventListener('submit', (e) => enviarComentario(e, id));
  } catch (erro) {
    mostrarStatus('Não foi possível carregar este post. Verifique sua conexão e tente de novo.', true);
    console.error(erro);
  }
}

// ---------- Envio de comentário (POST /comments) ----------
async function enviarComentario(evento, postId) {
  evento.preventDefault();
  const form = evento.target;
  const botao = $('botao-enviar');
  const msg = $('msg-form');

  const novo = {
    postId: Number(postId),
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    body: form.body.value.trim()
  };
  if (!novo.name || !novo.body) {
    msg.textContent = 'Preencha todos os campos.';
    msg.className = 'msg-form erro';
    return;
  }

  botao.disabled = true;
  msg.className = 'msg-form';
  msg.textContent = 'Enviando...';

  try {
    const criado = await buscarJSON(API_URL + '/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(novo)
    });
    // A API simulada devolve o objeto com id, mas não o guarda.
    // Por isso exibimos o que ela respondeu na própria página.
    $('lista-comentarios').appendChild(criarComentario({ ...novo, ...criado }));
    atualizarContador();
    form.reset();
    msg.textContent = 'Comentário enviado! (A API é simulada: ele some ao recarregar.)';
  } catch (erro) {
    msg.textContent = 'Não foi possível enviar o comentário. Tente novamente.';
    msg.className = 'msg-form erro';
    console.error(erro);
  } finally {
    botao.disabled = false;
  }
}
