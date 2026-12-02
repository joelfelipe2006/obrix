-- Acentua os nomes do catalogo, que aparecem nas telas (H-05).
-- A V2 ja foi publicada e nao pode ser editada: a correcao entra aqui, por nome.

UPDATE categoria_servico SET nome = 'Elétrica',
  descricao = 'Instalações e reparos elétricos residenciais' WHERE nome = 'Eletrica';
UPDATE categoria_servico SET nome = 'Hidráulica',
  descricao = 'Encanamento, vazamentos e instalações hidráulicas' WHERE nome = 'Hidraulica';
UPDATE categoria_servico SET descricao = 'Poda, corte de grama e manutenção de jardim'
  WHERE nome = 'Jardinagem';
UPDATE categoria_servico SET descricao = 'Montagem e reparo de móveis'
  WHERE nome = 'Marcenaria';
UPDATE categoria_servico SET nome = 'Refrigeração',
  descricao = 'Instalação e manutenção de ar-condicionado' WHERE nome = 'Refrigeracao';

UPDATE regiao_atuacao SET cidade = 'Goiânia' WHERE cidade = 'Goiania';
UPDATE regiao_atuacao SET cidade = 'Aparecida de Goiânia' WHERE cidade = 'Aparecida de Goiania';
UPDATE regiao_atuacao SET bairro = 'Jardim América' WHERE bairro = 'Jardim America';
