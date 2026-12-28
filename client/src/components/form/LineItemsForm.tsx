import { useModuleTranslation } from '@lifeforge/localization'
import {
  Box,
  Button,
  Card,
  CurrencyInput,
  Flex,
  Grid,
  Icon,
  NumberInput,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  TextAreaInput,
  WithDivide
} from '@lifeforge/ui'

export interface LineItem {
  id?: string
  description: string
  quantity: number
  rate: number
  order: number
}

interface LineItemsFormProps {
  items: LineItem[]
  currencySymbol: string
  onUpdateLineItem: (index: number, field: keyof LineItem, value: any) => void
  onRemoveLineItem: (index: number) => void
  onAddLineItem: () => void
}

export default function LineItemsForm({
  items,
  currencySymbol,
  onUpdateLineItem,
  onRemoveLineItem,
  onAddLineItem
}: LineItemsFormProps) {
  const { t } = useModuleTranslation()

  return (
    <Card>
      <Box display={{ base: 'none', lg: 'block' }}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell align="left" width="50%">
                <Flex align="center" gap="xs">
                  <Text size="sm" weight="medium">
                    {t('inputs.item')}
                  </Text>
                  <Icon color="dangerous" icon="uil:asterisk" size="0.75em" />
                </Flex>
              </TableHeaderCell>
              <TableHeaderCell>{t('inputs.quantity')}</TableHeaderCell>
              <TableHeaderCell>{t('inputs.rate')}</TableHeaderCell>
              <TableHeaderCell align="right">
                {t('inputs.amount')}
              </TableHeaderCell>
              <TableHeaderCell width="3rem" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item, index) => (
              <TableRow key={index} bg="transparent">
                <TableCell>
                  <TextAreaInput
                    placeholder="Item description"
                    value={item.description}
                    variant="plain"
                    onChange={val =>
                      onUpdateLineItem(index, 'description', val)
                    }
                  />
                </TableCell>
                <TableCell>
                  <NumberInput
                    icon=""
                    label=""
                    min={0}
                    value={item.quantity}
                    variant="plain"
                    onChange={val =>
                      onUpdateLineItem(index, 'quantity', val || 0)
                    }
                  />
                </TableCell>
                <TableCell>
                  <CurrencyInput
                    icon=""
                    label=""
                    prefix={currencySymbol}
                    value={item.rate}
                    variant="plain"
                    onChange={val => onUpdateLineItem(index, 'rate', val || 0)}
                  />
                </TableCell>
                <TableCell align="right">
                  <Text align="right" weight="medium">
                    {currencySymbol}{' '}
                    {(item.quantity * item.rate).toLocaleString('en-MY', {
                      maximumFractionDigits: 2,
                      minimumFractionDigits: 2
                    })}
                  </Text>
                </TableCell>
                <TableCell align="center" width="3rem">
                  {items.length > 1 && (
                    <Button
                      dangerous
                      icon="tabler:trash"
                      variant="plain"
                      onClick={() => onRemoveLineItem(index)}
                    />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>

      <Stack
        display={{ base: 'flex', lg: 'none' }}
        gap="none"
        pt={{ base: 'none', lg: 'md' }}
      >
        {items.map((item, index) => (
          <WithDivide key={index} axis="y">
            <Box position="relative" py="lg">
              <Stack gap="sm">
                <Box>
                  <Flex align="center" gap="xs" mb="xs">
                    <Text as="label" color="muted" size="sm">
                      {t('inputs.item')}
                    </Text>
                    <Icon color="dangerous" icon="uil:asterisk" size="0.75em" />
                  </Flex>
                  <TextAreaInput
                    placeholder="Item description"
                    value={item.description}
                    variant="plain"
                    onChange={val =>
                      onUpdateLineItem(index, 'description', val)
                    }
                  />
                </Box>
                <Grid gap="sm" templateCols={{ base: 1, sm: 2 }}>
                  <Box>
                    <Text
                      as="label"
                      color="muted"
                      display="block"
                      mb="xs"
                      size="sm"
                    >
                      {t('inputs.quantity')}
                    </Text>
                    <NumberInput
                      icon=""
                      label=""
                      min={0}
                      value={item.quantity}
                      variant="plain"
                      onChange={val =>
                        onUpdateLineItem(index, 'quantity', val || 0)
                      }
                    />
                  </Box>
                  <Box>
                    <Text
                      as="label"
                      color="muted"
                      display="block"
                      mb="xs"
                      size="sm"
                    >
                      {t('inputs.rate')}
                    </Text>
                    <CurrencyInput
                      prefix={currencySymbol}
                      value={item.rate}
                      variant="plain"
                      onChange={val =>
                        onUpdateLineItem(index, 'rate', val || 0)
                      }
                    />
                  </Box>
                </Grid>
                <Flex align="center" justify="between">
                  <Text color="muted">{t('inputs.amount')}:</Text>
                  <Text weight="medium">
                    {currencySymbol}{' '}
                    {(item.quantity * item.rate).toLocaleString('en-MY', {
                      maximumFractionDigits: 2,
                      minimumFractionDigits: 2
                    })}
                  </Text>
                </Flex>
              </Stack>

              {items.length > 1 && (
                <Box
                  position="absolute"
                  right="0"
                  style={{
                    transform: 'translateY(-50%)'
                  }}
                  top="50%"
                >
                  <Button
                    dangerous
                    icon="tabler:trash"
                    variant="plain"
                    onClick={() => onRemoveLineItem(index)}
                  />
                </Box>
              )}
            </Box>
          </WithDivide>
        ))}
      </Stack>

      <Box p="md">
        <Button
          icon="tabler:plus"
          variant="secondary"
          width="100%"
          onClick={onAddLineItem}
        >
          inputs.addLineItem
        </Button>
      </Box>
    </Card>
  )
}
