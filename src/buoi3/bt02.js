import React, { Component } from 'react';
import { Accordion } from 'react-scripts';

class ContentAccordion extends Component {
    constructor(props) {
        super(props);
        this.state = {
            content: []
        };
    }

    componentDidMount() {
        // Đọc nội dung từ Noidung_Baitap.txt (giả sử nội dung được truyền dưới dạng mảng tĩnh)
        const contentData = [
            { title: 'Câu Chuyện 1', text: 'Ngày xưa, có một chú cáo và một chú cò là bạn thân. Một ngày nọ, cáo mời cò đến nhà ăn tối, nhưng lại chỉ cho thức ăn trong một cái đĩa phẳng. Cò không thể ăn được, và cáo thì cười nhạo. Hôm sau, cò mời cáo và để thức ăn trong một cái bình cao. Cáo không thể ăn được và nhận ra bài học: phải biết tôn trọng người khác.' },
            
            { title: 'Câu Chuyện 2', text: 'Có một con kiến nhỏ thấy một giọt nước lớn trước mặt. Nó rất khát và định uống, nhưng giọt nước quá lớn khiến nó suýt bị ngã. Một con kiến khác đến và giúp đỡ, hai con cùng uống nước và trở nên thân thiết. Bài học là khi có người giúp đỡ, mọi khó khăn sẽ trở nên dễ dàng hơn.' },
        
            { title: 'Câu Chuyện 3', text: 'Trong một khu rừng, có một cây tre cao và một cây cỏ nhỏ. Khi gió mạnh thổi qua, cây tre bị uốn cong và cuối cùng gãy, còn cây cỏ nhỏ vẫn đứng yên. Cây tre nhận ra rằng đôi khi, biết linh hoạt và khiêm nhường lại là điều tốt nhất để tồn tại.' },
        
            { title: 'Câu Chuyện 4', text: 'Có một chàng trai thấy một con bướm đang cố gắng thoát khỏi cái kén. Anh ta thương hại và quyết định giúp bướm, nhưng khi bướm thoát ra, nó không thể bay vì chưa phát triển đủ. Chàng trai nhận ra rằng sự đấu tranh của bướm là cần thiết để nó mạnh mẽ hơn.' }
        ];
        
        this.setState({ content: contentData });
    }

    render() {
        return (
            <Accordion defaultActiveKey="0">
                {this.state.content.map((item, index) => (
                    <Accordion.Item eventKey={index.toString()} key={index}>
                        <Accordion.Header>{item.title}</Accordion.Header>
                        <Accordion.Body>
                            {item.text}
                        </Accordion.Body>
                    </Accordion.Item>
                ))}
            </Accordion>
        );
    }
}

export default ContentAccordion;