// Config Firebase
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

// --- CADASTRO ---
const signupForm = document.getElementById('signup-form');
if (signupForm) {
  signupForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;

    auth.createUserWithEmailAndPassword(email, password)
      .then((userCredential) => {
        const user = userCredential.user;

        // Criar documento no Firestore com pontos zerados
        db.collection("usuarios").doc(user.uid).set({
          email: user.email,
          pontos: 0
        })
        .then(() => {
          alert("Cadastro realizado com sucesso!");
          window.location.href = "/login"; // redirecione para a página de login
        })
        .catch((error) => {
          console.error("Erro ao criar documento do usuário:", error);
        });
      })
      .catch((error) => {
        alert("Erro no cadastro: " + error.message);
      });
  });
}

// --- LOGIN ---
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    auth.signInWithEmailAndPassword(email, password)
      .then((userCredential) => {
        const user = userCredential.user;
        alert("Login bem-sucedido!");

        db.collection("usuarios").doc(user.uid).get()
          .then((doc) => {
            if (doc.exists) {
              const dados = doc.data();
              const pontos = dados.pontos ?? 0;
              console.log("Pontos do usuário:", pontos);

              const pointsElement = document.getElementById("points");
              if (pointsElement) {
                pointsElement.textContent = `${pontos} 🌿`;
              }

              setTimeout(() => {
                window.location.href = "/home";
              }, 800);

            } else {
              console.log("Documento do usuário não encontrado.");
              window.location.href = "/home";
            }
          })
          .catch((error) => {
            console.error("Erro ao buscar pontos:", error);
            window.location.href = "/home";
          });
      })
      .catch((error) => {
        alert("Erro: " + error.message);
      });
  });
}

// --- PÁGINA HOME ---
function carregarPontosEmTempoReal() {
  auth.onAuthStateChanged((user) => {
    if (user) {
      db.collection("usuarios").doc(user.uid)
        .onSnapshot((doc) => {
          if (doc.exists) {
            const dados = doc.data();
            const pontos = dados.pontos ?? 0;

            const pointsElement = document.getElementById("points");
            if (pointsElement) {
              pointsElement.textContent = `${pontos} 🌿`;
            }
          } else {
            console.log("Documento do usuário não encontrado.");
          }
        }, (error) => {
          console.error("Erro no listener de pontos:", error);
        });
    } else {
      window.location.href = "/login";
    }
  });
}

if (window.location.pathname === "/home") {
  window.onload = carregarPontosEmTempoReal;
}

// --- ANIMAÇÃO DE PONTOS ---
function mostrarAnimacaoPontos(botao, pontosGanho) {
  const anim = document.createElement('span');
  anim.textContent = `+${pontosGanho} pontos!`;
  anim.className = 'points-animation';

  const rect = botao.getBoundingClientRect();

  anim.style.position = 'absolute';
  anim.style.left = rect.left + window.scrollX + 'px';
  anim.style.top = (rect.top + window.scrollY - 20) + 'px';

  document.body.appendChild(anim);

  setTimeout(() => {
    anim.remove();
  }, 2000);
}

// --- CONFIRMAR EXERCÍCIO ---
function confirmarExercicio(botao) {
  addPoints(5, botao);
}

// --- CONFIRMAR RECEITA ---
function confirmarReceita(botao) {
  addPoints(10, botao);
}

// --- ADICIONAR PONTOS NO FIRESTORE ---
function addPoints(pontosGanho, botao) {
  const user = auth.currentUser;
  if (!user) {
    alert("Você precisa estar logado para ganhar pontos!");
    return;
  }

  const userRef = db.collection("usuarios").doc(user.uid);

  userRef.get()
    .then((doc) => {
      if (doc.exists) {
        const dados = doc.data();
        const pontosAtuais = dados.pontos ?? 0;
        const novosPontos = pontosAtuais + pontosGanho;

        userRef.update({ pontos: novosPontos })
          .then(() => {
            mostrarAnimacaoPontos(botao, pontosGanho);
            const pointsElement = document.getElementById("points");
            if (pointsElement) {
              pointsElement.textContent = `${novosPontos} 🌿`;
            }
            console.log("Pontos atualizados no Firestore:", novosPontos);
          })
          .catch((error) => {
            console.error("Erro ao atualizar pontos:", error);
          });
      } else {
        console.log("Documento do usuário não encontrado ao adicionar pontos.");
      }
    })
    .catch((error) => {
      console.error("Erro ao buscar documento para adicionar pontos:", error);
    });
}

// --- NOVA FUNÇÃO: SUBTRAIR PONTOS LOCALMENTE (SEM FIRESTORE) ---
function subtrairPontosLocalmente(valor) {
  const pointsElement = document.getElementById("points");
  if (!pointsElement) {
    console.error("Elemento de pontos não encontrado!");
    return;
  }
  
  // Pega a pontuação atual no texto (ex: "15 🌿")
  let texto = pointsElement.textContent;
  let pontosAtuais = parseInt(texto); // tenta converter para número
  
  if (isNaN(pontosAtuais)) {
    pontosAtuais = 0;
  }
  
  if (pontosAtuais < valor) {
    alert("Você não tem pontos suficientes para esse prêmio!");
    return;
  }
  
  const novosPontos = pontosAtuais - valor;
  pointsElement.textContent = `${novosPontos} 🌿`;
  
  console.log(`Subtraídos ${valor} pontos. Pontos restantes: ${novosPontos}`);
}

// Exemplo de uso da subtração:
// subtrairPontosLocalmente(10);
const bpmDisplay = document.getElementById('bpm');
const bpmButton = document.getElementById('bpm-button');
const bpmLine = document.getElementById('bpm-line');
const canvas = document.getElementById('bpm-graph');
const ctx = canvas.getContext('2d');

// Verifica se os elementos foram encontrados
if (!bpmDisplay || !bpmButton || !bpmLine || !canvas) {
    console.error('Um ou mais elementos não foram encontrados no DOM.');
}

// Define o tamanho do canvas
canvas.width = 400;
canvas.height = 200;

let intervalId = null;
const dataPoints = [];
const maxPoints = 100;

// Funções adicionais aqui...
