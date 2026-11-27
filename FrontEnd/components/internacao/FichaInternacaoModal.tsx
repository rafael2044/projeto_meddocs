'use client';

import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import { Box, Button, Flex, Heading, IconButton, Text } from '@chakra-ui/react';
import { maskCartaoSUS, maskCPF, maskTelefone } from '@/utils/masks';
import { Icon } from '@iconify/react';

interface FichaInternacaoModalProps {
    isOpen: boolean;
    onClose: () => void;
    dadosInternacao: any | null;
}

export function FichaInternacaoModal({ isOpen, onClose, dadosInternacao }: FichaInternacaoModalProps) {
    const printRef = useRef<HTMLDivElement>(null);

    const imprimirFicha = useReactToPrint({
        contentRef: printRef,
        documentTitle: `Ficha_Internacao_${dadosInternacao?.paciente?.nome?.replace(/\s+/g, '_') || 'Doc'}`,
        onAfterPrint: () => toast.success('Documento impresso!')
    });

    const calcularIdade = (dataNasc?: string) => {
        if (!dataNasc) return '';
        const hoje = new Date();
        const nascimento = new Date(dataNasc);
        let idade = hoje.getFullYear() - nascimento.getFullYear();
        const m = hoje.getMonth() - nascimento.getMonth();
        if (m < 0 || (m === 0 && hoje.getDate() < nascimento.getDate())) idade--;
        return `${idade} Anos`;
    };

    if (!isOpen || !dadosInternacao) return null;

    return (
        <>
            <style>{`
        @media print {
          @page { margin: 10mm; size: A4; }
          body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

            <Flex
                position="fixed"
                inset={0}
                zIndex={90}
                align="center"
                justify="center"
                bg="rgba(15, 23, 42, 0.7)"
                backdropFilter="blur(4px)"
                p={4}
            >
                <Flex
                    bg="bg.canvas"
                    rounded="xl"
                    shadow="2xl"
                    w="full"
                    maxW="5xl"
                    h="95vh"
                    direction="column"
                    overflow="hidden"
                    _print={{
                        shadow: 'none',
                        border: 'none',
                        rounded: 'none',
                        w: 'full',
                        maxW: 'none',
                        h: 'auto',
                    }}
                >
                    {/* Cabeçalho do Modal (Não aparece na impressão) */}
                    <Flex
                        px={6}
                        py={4}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        justify="space-between"
                        align="center"
                        flexShrink={0}
                        _print={{ display: 'none' }}
                    >
                        <Heading
                            as="h2"
                            fontSize="xl"
                            fontWeight="semibold"
                            color="fg.primary"
                            display="flex"
                            alignItems="center"
                            gap={2}
                        >
                            <Icon icon="lucide:file-text" width={20} height={20} />
                            Ficha de Internação (Impressão)
                        </Heading>
                        <IconButton
                            type="button"
                            onClick={onClose}
                            aria-label="Fechar"
                            variant="ghost"
                            size="sm"
                            color="fg.muted"
                            _hover={{ color: 'red.600', bg: { base: 'red.50', _dark: 'red.950/30' } }}
                            rounded="lg"
                        >
                            <Icon icon="lucide:x" width={20} height={20} />
                        </IconButton>
                    </Flex>

                    <Box
                        p={{ base: 4, sm: 8 }}
                        overflowY="auto"
                        bg="bg.muted"
                        flex={1}
                        display="flex"
                        justifyContent="center"
                        alignItems="flex-start"
                        _print={{ p: 0, bg: 'white' }}
                    >
                        {/* O DOCUMENTO A SER IMPRESSO */}
                        <Box
                            ref={printRef}
                            bg="white"
                            color="black"
                            p={8}
                            shadow="sm"
                            borderWidth="1px"
                            borderColor="slate.300"
                            w="full"
                            maxW="4xl"
                            h="fit-content"
                            fontSize="xs"
                            fontFamily="body"
                            lineHeight="tight"
                            _print={{
                                fontSize: '0.6875rem',
                                shadow: 'none',
                                border: 'none',
                                p: 0,
                                m: 0,
                            }}
                        >
                            {/* CABEÇALHO CLÍNICA */}
                            <Box textAlign="center" mb={4}>
                                <Heading as="h1" fontWeight="bold" fontSize="lg" textTransform="uppercase" letterSpacing="wider" color="black">
                                    {process.env.NEXT_PUBLIC_APP_NAME || 'CLINICSMART'}
                                </Heading>
                                <Heading as="h2" fontWeight="semibold" fontSize="md" mt={1} textDecoration="underline" color="black">
                                    TERMO E FICHA DE INTERNAÇÃO
                                </Heading>
                            </Box>

                            <Flex borderWidth="2px" borderColor="black" w="full" direction="column" bg="white">
                                {/* Linha 1: Dados de Registro */}
                                <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0} bg="gray.100" _print={{ bg: 'gray.100' }}>
                                    <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Num. Ficha: <Text as="b" fontSize="sm">{dadosInternacao.num_ficha || dadosInternacao.id}</Text>
                                    </Box>
                                    <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Nº do Prontuário: <Text as="b" fontSize="sm">{dadosInternacao.paciente?.numero_prontuario || dadosInternacao.paciente_id}</Text>
                                    </Box>
                                    <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Data da Internação: <b>{new Date(dadosInternacao.data_internacao).toLocaleDateString('pt-BR')}</b>
                                    </Box>
                                    <Box w="25%" p={1.5}>
                                        Hora da Internação: <b>{new Date(dadosInternacao.data_internacao).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b>
                                    </Box>
                                </Flex>

                                {/* Linha 2: Paciente (Nome) */}
                                <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0}>
                                    <Box w="full" p={1.5}>
                                        Nome do Paciente: <Text as="b" textTransform="uppercase" fontSize="sm">{dadosInternacao.paciente?.nome}</Text>
                                    </Box>
                                </Flex>

                                {/* Linha 3: Paciente (Dados Pessoais) */}
                                <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0}>
                                    <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Nascimento: <b>{new Date(dadosInternacao.paciente?.data_nascimento || '').toLocaleDateString('pt-BR')}</b>
                                    </Box>
                                    <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Idade: <b>{calcularIdade(dadosInternacao.paciente?.data_nascimento)}</b>
                                    </Box>
                                    <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Sexo: <b>{dadosInternacao.paciente?.sexo || 'N/A'}</b>
                                    </Box>
                                    <Box w="25%" p={1.5}>
                                        Cor/Raça: <Text as="b" textTransform="uppercase">{dadosInternacao.paciente?.raca_cor || 'N/A'}</Text>
                                    </Box>
                                </Flex>

                                {/* Linha 4: Documentos e Contatos */}
                                <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0}>
                                    <Box w="33.333%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        CPF: <b>{maskCPF(dadosInternacao.paciente?.cpf || '')}</b>
                                    </Box>
                                    <Box w="33.333%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Cartão SUS: <b>{maskCartaoSUS(dadosInternacao.paciente?.cartao_sus || '') || 'N/A'}</b>
                                    </Box>
                                    <Box w="33.333%" p={1.5}>
                                        Telefone: <b>{maskTelefone(dadosInternacao.paciente?.telefone || '') || 'N/A'}</b>
                                    </Box>
                                </Flex>

                                {/* Linha 5: Endereço e Filiação */}
                                <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0}>
                                    <Box w="55%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Endereço: <Text as="b" textTransform="uppercase">{dadosInternacao.paciente?.endereco || 'N/A'}</Text>
                                    </Box>
                                    <Box w="30%" p={1.5} borderRightWidth="1px" borderColor="black">
                                        Setor/Enfermaria: <Text as="b" textTransform="uppercase">{dadosInternacao.enfermaria?.nome}</Text>
                                    </Box>
                                    <Box w="15%" p={1.5}>
                                        Leito: <Text as="b" textTransform="uppercase" fontSize="sm">{dadosInternacao.leito?.numero}</Text>
                                    </Box>
                                </Flex>

                                {/* Linha 6: Dados da Internação Hospitalar */}
                                <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0} bg="gray.100" _print={{ bg: 'gray.100' }}>
                                    <Box w="50%" p={1.5}>
                                        Nome da Mãe: <Text as="b" textTransform="uppercase">{dadosInternacao.paciente?.nome_mae || 'N/A'}</Text>
                                    </Box>
                                </Flex>

                                {/* TERMO DE RESPONSABILIDADE */}
                                <Box p={4} bg="white" textAlign="justify" lineHeight="relaxed">
                                    <Heading as="h3" fontSize="xs" fontWeight="bold" textAlign="center" textDecoration="underline" mb={3} color="black">
                                        TERMO DE AUTORIZAÇÃO E RESPONSABILIDADE
                                    </Heading>
                                    <Text mb={2}>
                                        Autorizo o Corpo Clínico do Hospital a praticar qualquer tratamento Médico ou Cirúrgico que for julgado necessário ou prudente (Operação, Anestesia, Transfusão, Remoção ou Transferência). Tive a oportunidade de fazer perguntas, que foram respondidas satisfatoriamente. Entendo que não exista garantia absoluta sobre os resultados a serem obtidos.
                                    </Text>
                                    <Text mb={2}>
                                        É proibida a entrada de bens e valores pessoais durante o período de internação hospitalar. O hospital não se responsabiliza pelo extravio ou dano de bens e valores não declarados e entregues formalmente à tesouraria.
                                    </Text>
                                    <Text mb={2}>
                                        Na ocorrência da saída do paciente, fora da hipótese da alta médica, o hospital ficará isento de qualquer responsabilidade pelo mesmo e pelos seus atos.
                                    </Text>
                                    <Text fontWeight="bold" mt={4}>
                                        Declaro que li (ou leram para mim) este documento, compreendi seu conteúdo, sou responsável pelo paciente e concordo com os termos descritos acima.
                                    </Text>

                                    {/* ASSINATURAS: APENAS RESPONSÁVEL NO CENTRO */}
                                    <Flex justify="center" mt={16} pt={4} textAlign="center">
                                        <Box w="58%">
                                            <Box borderTopWidth="1px" borderColor="black" mb={1} />
                                            <Text fontSize="0.625rem">Assinatura do Responsável</Text>
                                        </Box>
                                    </Flex>
                                </Box>
                            </Flex>

                            <Box textAlign="right" fontSize="0.625rem" color="gray.500" mt={2} display="none" _print={{ display: 'block' }}>
                                Impresso em: {new Date().toLocaleString('pt-BR')}
                            </Box>
                        </Box>
                    </Box>

                    {/* Rodapé do Modal com Botões (Não aparece na impressão) */}
                    <Flex
                        px={6}
                        py={4}
                        borderTopWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        justify="flex-end"
                        flexShrink={0}
                        gap={3}
                        _print={{ display: 'none' }}
                    >
                        <Button
                            type="button"
                            onClick={onClose}
                            variant="subtle"
                            colorPalette="slate"
                            rounded="lg"
                            px={4}
                            py={2}
                            h="auto"
                            fontWeight="medium"
                        >
                            Fechar
                        </Button>
                        <Button
                            type="button"
                            onClick={() => imprimirFicha()}
                            colorPalette="blue"
                            rounded="lg"
                            px={5}
                            py={2}
                            h="auto"
                            fontWeight="medium"
                            shadow="sm"
                        >
                            <Icon icon="lucide:printer" width={16} height={16} />
                            Imprimir Ficha
                        </Button>
                    </Flex>
                </Flex>
            </Flex>
        </>
    );
}
