public class SmartfloVFController {

    public Id recordId { get; set; }
	public String resultMessage { get; set; }
    public SmartfloVFController(ApexPages.StandardController sc) {
        this.recordId = sc.getId();
    }

    public PageReference makeCall() {

        // Correct null check for Id
        if (recordId == null) {
            ApexPages.addMessage(new ApexPages.Message(
                ApexPages.Severity.ERROR, 'Record ID is missing'
            ));
            return null;
        }

        String result = DialplanCall.makeCallOut(recordId);
        if (String.isNotBlank(result) && result.toUpperCase().contains('SUCCESS')) {
            resultMessage = 'Success';
        } else {
            resultMessage = result;
        }
        return null;
    }
}