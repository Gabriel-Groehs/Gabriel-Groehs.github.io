/* Estante de referência — capas em assets/deep_learning/capas (Open Library). */
(function(){
const DL = window.DL = window.DL || {}; DL.books = DL.books || {};
const C = k => `assets/deep_learning/capas/${k}.jpg`;
Object.assign(DL.books, {
  goodfellow:{t:'Deep Learning', a:'Ian Goodfellow, Yoshua Bengio & Aaron Courville', y:2016, p:'MIT Press', isbn:'9780262035613', img:C('goodfellow'), col:'#5b4a8b',
    why:'O tratado de referência: álgebra, probabilidade e otimização como base, depois redes feedforward, regularização, convoluções, recorrência, autoencoders e modelos generativos profundos.'},
  prince:{t:'Understanding Deep Learning', a:'Simon J. D. Prince', y:2023, p:'MIT Press', isbn:'9780262048644', img:C('prince'), col:'#1f5e7a',
    why:'O livro mais didático e atual: figuras limpas, um capítulo por família (residuais, transformers, GNNs, GANs, fluxos, VAEs, difusão, RL) e notebooks gratuitos.'},
  bishop:{t:'Deep Learning: Foundations and Concepts', a:'Christopher M. Bishop & Hugh Bishop', y:2024, p:'Springer', isbn:'9783031454677', img:C('bishop'), col:'#1c4a77',
    why:'A visão probabilística de Bishop aplicada ao deep learning moderno: retropropagação, convoluções, transformers, GNNs, GANs, autoencoders, fluxos e difusão com notação rigorosa.'},
  d2l:{t:'Dive into Deep Learning', a:'Aston Zhang, Zachary C. Lipton, Mu Li & Alexander J. Smola', y:2023, p:'Cambridge University Press', isbn:'9781009389433', img:C('d2l'), col:'#2d6a4f',
    why:'Teoria com código executável (PyTorch, JAX, TensorFlow) para cada arquitetura: CNNs modernas, RNNs, atenção, transformers, otimização e GANs.'},
  murphy1:{t:'Probabilistic Machine Learning: An Introduction', a:'Kevin P. Murphy', y:2022, p:'MIT Press', isbn:'9780262046824', img:C('murphy1'), col:'#0f3b57',
    why:'Ponte entre estatística e redes neurais: MLPs para dados tabulares, redes para imagens e para sequências, com a linguagem probabilística da inferência.'},
  murphy2:{t:'Probabilistic Machine Learning: Advanced Topics', a:'Kevin P. Murphy', y:2023, p:'MIT Press', isbn:'9780262048439', img:C('murphy2'), col:'#0f3b57',
    why:'O volume avançado: VAEs, modelos autorregressivos, fluxos normalizadores, modelos baseados em energia, difusão, GANs e aprendizado por reforço.'},
  geron:{t:'Hands-On Machine Learning with Scikit-Learn, Keras & TensorFlow', a:'Aurélien Géron', y:2022, p:"O'Reilly", isbn:'9781098125974', img:C('geron'), col:'#7a2e2e',
    why:'O guia prático mais usado: do perceptron às CNNs, RNNs, atenção, autoencoders, GANs, difusão e RL, sempre com código e boas práticas de treino.'},
  chollet:{t:'Deep Learning with Python', a:'François Chollet', y:2021, p:'Manning', isbn:'9781617296864', img:C('chollet'), col:'#30475e',
    why:'Do criador do Keras: intuição limpa para visão, séries temporais, texto e modelos generativos, com ênfase no fluxo de trabalho real.'},
  stevens:{t:'Deep Learning with PyTorch', a:'Eli Stevens, Luca Antiga & Thomas Viehmann', y:2020, p:'Manning', isbn:'9781617295263', img:C('stevens'), col:'#9c3d1c',
    why:'Tensores, autograd e treinamento em PyTorch explicados de dentro para fora, até um projeto completo de detecção em imagens médicas.'},
  szeliski:{t:'Computer Vision: Algorithms and Applications', a:'Richard Szeliski', y:2022, p:'Springer', isbn:'9783030343712', img:C('szeliski'), col:'#1a6e8a',
    why:'A referência de visão computacional; a 2ª edição traz capítulos de deep learning e reconhecimento (classificação, detecção, segmentação).'},
  tunstall:{t:'Natural Language Processing with Transformers', a:'Lewis Tunstall, Leandro von Werra & Thomas Wolf', y:2022, p:"O'Reilly", isbn:'9781098136796', img:C('tunstall'), col:'#5c2d6e',
    why:'Anatomia do transformer e das famílias encoder (BERT), decoder (GPT) e encoder-decoder, escrita pela equipe da Hugging Face.'},
  raschka:{t:'Build a Large Language Model (From Scratch)', a:'Sebastian Raschka', y:2024, p:'Manning', isbn:'9781633437166', img:C('raschka'), col:'#3e2a4f',
    why:'Constrói um GPT do zero: tokenização, atenção causal multi-cabeça, blocos transformer, pré-treino e ajuste fino, linha a linha.'},
  alammar:{t:'Hands-On Large Language Models', a:'Jay Alammar & Maarten Grootendorst', y:2024, p:"O'Reilly", isbn:'9781098150969', img:C('alammar'), col:'#6b4a2b',
    why:'O autor do "Illustrated Transformer": embeddings, atenção, representações e modelos de linguagem explicados com centenas de figuras.'},
  foster:{t:'Generative Deep Learning', a:'David Foster', y:2023, p:"O'Reilly", isbn:'9781098134181', img:C('foster'), col:'#2f5d50',
    why:'Mapa completo dos modelos generativos: VAEs, GANs, autorregressivos, fluxos, modelos de energia, difusão e multimodais, com implementações.'},
  sutton:{t:'Reinforcement Learning: An Introduction', a:'Richard S. Sutton & Andrew G. Barto', y:2018, p:'MIT Press', isbn:'9780262039246', img:C('sutton'), col:'#4b5d2e',
    why:'O texto fundador do RL: processos de decisão, diferença temporal, Q-learning, aproximação de funções e gradiente de política.'},
  hamilton:{t:'Graph Representation Learning', a:'William L. Hamilton', y:2020, p:'Morgan & Claypool', isbn:'9781681739632', img:'', col:'#7a5a12',
    why:'Síntese curta e rigorosa de embeddings de nós e redes neurais em grafos: passagem de mensagens, GCN, GAT e fundamentos teóricos.'},
  joseph:{t:'Modern Time Series Forecasting with Python', a:'Manu Joseph', y:2022, p:'Packt', isbn:'9781803246802', img:C('joseph'), col:'#1d3557',
    why:'Previsão de séries com ML e deep learning: RNNs, atenção, N-BEATS, Temporal Fusion Transformer e boas práticas de validação.'}
});
})();
