({
    doInit : function(component, event, helper) {
        var action = component.get("c.makeCallOut");

        action.setParams({
            recordId : component.get("v.recordId")
        });

        action.setCallback(this, function(response) {
            var state = response.getState();

            if (state === "SUCCESS") {
                var result = response.getReturnValue();

                // 🔹 Convert JSON string to JS object
                var parsedResult = JSON.parse(result);

                // 🔹 Check success
                if (parsedResult.success) {
                    console.log("✅ Success:", parsedResult.message);
                    component.set("v.message", 'Called Successfully');
                    component.set("v.isSuccess", parsedResult.success);
                } else {
                    console.log("❌ Failed:", parsedResult.message);
                    component.set("v.message", parsedResult.message);
                    component.set("v.isSuccess", false);
                }

                console.log("Ref Id:", parsedResult.ref_id);

            } else {
                console.error("Apex Error:", response.getError());
                component.set("v.message", response.getError());
                component.set("v.isSuccess", false);
            }
        });

        $A.enqueueAction(action);
    }
})