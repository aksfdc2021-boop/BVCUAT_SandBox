public class BVCShipmentTaxCalculations {
    public static void UpdateTaxes(List<Shipment__c> Shipmentsdata) {
       // Collections Declarations
        List<Shipment__c> UpdatedShipmentsWithTax = new List<Shipment__c>();
        List<Tariff_Master_Table_Ieship__mdt> IeShipMaster = [SELECT Country__c, Shipper__c, Zone1__c,Zone2__c FROM Tariff_Master_Table_Ieship__mdt];
        List<Tariff_Master_Table_IVALShip__mdt> IVALShipMaster=[SELECT Country__c, Zone1__c,Zone2__c FROM Tariff_Master_Table_IVALShip__mdt];
        List<Tariff_Rates_Ieship__mdt> mdtList =new List<Tariff_Rates_Ieship__mdt>();
        List<Tariff_Rates_IVALShip__mdt> mdtVAlList =new List<Tariff_Rates_IVALShip__mdt>();
        // Loop the shipments
        for (Shipment__c s : Shipmentsdata) {
            if(s.Type__c == 'IValship' || s.Type__c == 'IEShip'){
                // Variable Declarations
            string zone1 =''; // Variable to store the zone1
            string zone2 =''; // Variable to store the zone2
            string zone =''; // Variable to store the final zone
            decimal price = 0; // Variable to store the price
            decimal packagescount=s.Pkgs__c!=null?s.Pkgs__c:0;
            decimal dutyamount=s.Duty_amount__c!=null?s.Duty_amount__c:0;
            decimal weight=((s.Vm_Wt__c)*1000)>((s.Gr_Wt_and_UOM_By_default_its_KGS__c)*1000)?(s.Vm_Wt__c)*1000:(s.Gr_Wt_and_UOM_By_default_its_KGS__c)*1000;
            Decimal USDInvoiceValue = Decimal.valueOf(s.Invoice_Value__c);
             if (s.Type__c == 'IEship') {   
            // Fetch the zone from Tariff Master Table Ieship metadata based on
            // country and shipper.
            for (Tariff_Master_Table_Ieship__mdt mtd1 : IeShipMaster) {
                if ((((mtd1.Country__c).toUpperCase() == (s.Country__c).toUpperCase()) && mtd1.Shipper__c == s.Through__c)||
                    (((mtd1.Country__c).toUpperCase() == (s.Country__c).toUpperCase()) && mtd1.Shipper__c =='')) {
                        zone1 = mtd1.Zone1__c;
                        zone2 = mtd1.Zone2__c;
                    }
            }
            // Fetch the price from Tariff Rates Ieship metadata based on origin, zone
            // and shipper.
            zone=zone2!=null?zone2:zone1;
            system.debug('shipper'+s.Through__c+'subtype'+s.Sub_Type__c+'origin'+s.Origin_Ieship__c+'zone'+zone);
            mdtList = [SELECT Shipper__c,Origin__c,Price__c FROM Tariff_Rates_Ieship__mdt WHERE Type__c=:s.Sub_Type__c and zone__c = : zone];
            for (Tariff_Rates_Ieship__mdt rate : mdtList) {
                if (rate.Shipper__c != null && rate.Shipper__c.contains(s.Through__c) &&
                    rate.Origin__c != null && rate.Origin__c.contains(s.Origin_Ieship__c)) {
                    price = rate.Price__c;
                }
            }
            // IEShip Tariff Calculation Starts            
                // Freight Charge
                if (s.Sub_Type__c == 'SINGLEPACKAGE') {
                    s.Freight_Charges__c = price;
                } else if (s.Sub_Type__c == 'BreakBulk') {
                    if (packagescount < 5) {
                        s.Freight_Charges__c = 5 * price;
                    } else {
                        s.Freight_Charges__c = packagescount * price;
                    }
                } else if (s.Sub_Type__c == 'FBA USA') {
                    if (packagescount < 2) {
                        s.Freight_Charges__c = 2 * price;
                    } else {
                        s.Freight_Charges__c = packagescount * price;
                    }
                }
                system.debug('FreightCharge'+s.Freight_Charges__c);
                
                // Excess Charge
                Tariff_Fixed_Rates__mdt excesschargerate =Tariff_Fixed_Rates__mdt.getInstance(s.Through__c + 'Excess');
                if (s.Sub_Type__c == 'SINGLEPACKAGE') {
                    s.Excess_charges__c =Math.ceil((weight - 250) / 500)* (excesschargerate.Rate__c);
                    system.debug('ExcessCharge'+s.Excess_charges__c);
                } else if (s.Sub_Type__c == 'BreakBulk') {
                    s.Excess_charges__c =Math.ceil((weight - 3000) / 500)* (excesschargerate.Rate__c);
                    system.debug('ExcessCharge'+s.Excess_charges__c);
                } else if (s.Sub_Type__c == 'FBA USA') {
                    s.Excess_charges__c =Math.ceil((weight - 1000) / 500)* (excesschargerate.Rate__c);
                    system.debug('ExcessCharge'+s.Excess_charges__c);
                }
                
                // Value Handling Charge
                Tariff_Fixed_Rates__mdt Valuehandlingchargerate =Tariff_Fixed_Rates__mdt.getInstance('ValueHandling' + s.Through__c + 'IEShip');
                if (USDInvoiceValue > 5000) {
                    s.Value_Handling_Charges__c = Valuehandlingchargerate.Rate__c;
                    system.debug('ValueHandling'+ s.Value_Handling_Charges__c);
                }
                
                // Trans Liability/Insurance
                if (USDInvoiceValue <= 5000) {
                    s.Liability_Charges__c = (USDInvoiceValue * 0.005)>500?USDInvoiceValue * 0.005:500;
                    system.debug('Liability'+s.Liability_Charges__c);
                }
                if (USDInvoiceValue > 5000) {
                    if (s.Sub_Type__c == 'SINGLEPACKAGE') {
                        s.Liability_Charges__c = (USDInvoiceValue * 0.002)>500?USDInvoiceValue * 0.002:500;
                    }
                    if (s.Sub_Type__c == 'BreakBulk' || s.Through__c == 'FBA USA') {
                        s.Liability_Charges__c = (USDInvoiceValue * 0.005)>500?USDInvoiceValue * 0.005:500;
                    }
                    system.debug('Liability'+s.Liability_Charges__c);
                }
                
                // Custom Clearance
                if (s.Origin_Address_City__c == 'SURAT') {
                    Tariff_Fixed_Rates__mdt SuratCC =Tariff_Fixed_Rates__mdt.getInstance('SRTCustomClearance');
                    s.Custom_Clearance__c = SuratCC.Rate__c;
                    system.debug('CustomClearance'+s.Custom_Clearance__c);
                }
                
                // Adult Signature
                Tariff_Fixed_Rates__mdt AdultSignature =Tariff_Fixed_Rates__mdt.getInstance('AdultSignatureIEShip');
                s.Adult_Signature__c = AdultSignature.Rate__c;
                system.debug('adultsign'+s.Adult_Signature__c);
                
                // DDP
                s.DDP__c = 950 + (0.025 * dutyamount);
                system.debug('DDP'+s.DDP__c);
                
                // Domestic Movement(FBA only)
                if(s.Sub_Type__c=='FBA USA'){
                    Tariff_Fixed_Rates__mdt DomMov =Tariff_Fixed_Rates__mdt.getInstance('DomesticMovementFBA');
                    s.Domestic_Movement__c = DomMov.Rate__c;
                    system.debug('DomesticMovement'+s.Domestic_Movement__c); 
                }
                // UpdatedShipmentsWithTax.add(s1);
            } else if (s.Type__c == 'IValship') {
                // Fetch the zone from Tariff Master Table IVALShip metadata based on
            // country and shipper.
            for (Tariff_Master_Table_IVALShip__mdt mtd1 : IVALShipMaster) {
                if ((mtd1.Country__c).toUpperCase() == (s.Country__c).toUpperCase()) {
                        zone1 = mtd1.Zone1__c;
                        zone2 = mtd1.Zone2__c;
                    }
            }
            // Fetch the price from Tariff Rates Ieship metadata based on origin, zone
            // and shipper.
                if((weight/1000) <=1){
                    zone=s.Through__c =='FEDEX'?zone1:zone2;
                    mdtVAlList = [SELECT Shipper__c,Weight__c,Price__c,Zone__c,Invoice_Value__c FROM Tariff_Rates_IVALShip__mdt WHERE Shipper__c=:s.Through__c and zone__c = : zone order by Invoice_Value__c asc];
                    for (Tariff_Rates_IVALShip__mdt rate : mdtVAlList) {
                        if(USDInvoiceValue <= Integer.valueOf(rate.Invoice_Value__c)){
                            price=rate.Price__c;
                        } 
                    }
                }else{
                   mdtVAlList = [SELECT Shipper__c,Weight__c,Price__c,Zone__c,Invoice_Value__c FROM Tariff_Rates_IVALShip__mdt WHERE Shipper__c = ''];
                    for (Tariff_Rates_IVALShip__mdt rate : mdtVAlList) {
                        if((rate.zone__c).contains(zone1)||(rate.zone__c).contains(zone2)){
                            if(weight/1000 >1 && weight/1000 <=5 && rate.Weight__c=='1-5'){
                            	price=rate.Price__c;
                            }else if(weight/1000 >5 && weight/1000 <=40 && rate.Weight__c=='5-40'){
                                price=rate.Price__c;
                            }
                        } 
                    }
                }
                // Freight Charge
                 s.Freight__c=price;
                // Excess Charge
                s.Excess_charges__c=Math.ceil((weight/1000)-1)*price;
                // Fuel Charge
                if(Math.ceil(weight/1000) > 40){
                    s.Fuel_Surcharge__c=(Math.ceil((weight/1000)-40-1)*price)*0.4;
                }
                // Peak Surcharge
                s.Peak_Surcharge__c=150+Math.ceil((weight/1000)-40)*150;
                // Trans Liability/Insurance
                if(USDInvoiceValue < 25000){
                    s.Liability_Charges__c=((0.25 / 100)*USDInvoiceValue)<500?500:(0.25 / 100)*USDInvoiceValue; 
                }
                // DDP
                s.DDP__c=950+(2.5/100)*s.Duty_amount__c;
                // Adult Signature
                Tariff_Fixed_Rates__mdt Adultsignaturerate =Tariff_Fixed_Rates__mdt.getInstance('AdultSignatureIVALShip');
                s.Adult_Signature__c=(Adultsignaturerate.Rate__c)*s.Pkgs__c;
                // Security Surcharge
                Tariff_Fixed_Rates__mdt SecuritySurcharge =Tariff_Fixed_Rates__mdt.getInstance('SECURITYSURCHARGEIVALShip');
                s.Security_Surcharge__c=SecuritySurcharge.Rate__c*s.Pkgs__c;
                // Terminal Charges
                Tariff_Fixed_Rates__mdt Terminalcharge =Tariff_Fixed_Rates__mdt.getInstance('TERMINALCHARGESIVALShip');
                s.Terminal_Charges__c=Terminalcharge.Rate__c*s.Pkgs__c;
                // Advance Shipment Information(ASI)
                Tariff_Fixed_Rates__mdt ASIcharge =Tariff_Fixed_Rates__mdt.getInstance('ASIIVALShip');
                s.Advance_Shipment_Information__c=ASIcharge.Rate__c*s.Pkgs__c;
                // Custom Clearance(If Surat)
                if(s.Origin_Ieship__c =='SRT') s.Custom_Clearance__c=500;
                // Surat Transportation
                // Custodian Charges
                // Remote Area Delivery Surcharge
                // Address Correction Surcharge
                // Oversize piece Surcharge
                // GST
                // Destination Handling Charges
            }
            }   
        }
    }
}