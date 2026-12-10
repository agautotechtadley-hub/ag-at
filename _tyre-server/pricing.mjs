// The API runtime supplies the private pricing configuration. Fastrac's input
// is the net trade cost in pence. Service fees are final amounts per tyre.
export function createTyrePricer({
  markupBasisPoints,
  taxBasisPoints,
  fittingThrough16Pence,
  fitting17To20Pence,
  fittingFrom21Pence
}) {
  const values = [
    markupBasisPoints, taxBasisPoints,
    fittingThrough16Pence, fitting17To20Pence, fittingFrom21Pence
  ];
  if (!values.every((value) => Number.isSafeInteger(value) && value >= 0)) {
    throw new RangeError('Invalid tyre price configuration');
  }

  const basis = 10_000n;
  const multiplier = (basis + BigInt(markupBasisPoints)) * (basis + BigInt(taxBasisPoints));
  const divisor = basis * basis;
  const fittingFees = [
    { maximumDiameter: 16, pence: BigInt(fittingThrough16Pence) },
    { maximumDiameter: 20, pence: BigInt(fitting17To20Pence) },
    { maximumDiameter: Infinity, pence: BigInt(fittingFrom21Pence) }
  ];

  return function fullyFittedUnitPence(tradeNetPence, rimDiameterInches) {
    if (!Number.isSafeInteger(tradeNetPence) || tradeNetPence <= 0 ||
        !Number.isSafeInteger(rimDiameterInches) || rimDiameterInches <= 0) {
      throw new RangeError('Expected a positive trade price and whole-inch rim diameter');
    }

    const fee = fittingFees.find(({ maximumDiameter }) => rimDiameterInches <= maximumDiameter);
    const totalNumerator = BigInt(tradeNetPence) * multiplier + fee.pence * divisor;
    const roundedPence = (totalNumerator + divisor / 2n) / divisor;
    if (roundedPence > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new RangeError('Tyre price exceeds the supported range');
    }
    return Number(roundedPence);
  };
}
